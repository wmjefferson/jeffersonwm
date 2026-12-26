<?php
// Owner-only widget endpoint. The database config lives outside the document root.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');

function reply($code, $payload) {
    http_response_code($code);
    echo json_encode($payload, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
if (!in_array($method, ['GET','POST'], true)) reply(405, ['error'=>'Unsupported request.']);
if ($method === 'POST' && (!in_array($_SERVER['HTTP_ORIGIN'] ?? '', ['https://jeffersonwm.com','https://www.jeffersonwm.com'], true)
    || ($_SERVER['HTTP_X_WIDGET_ACTION'] ?? '') !== 'repin')) reply(403, ['error'=>'Invalid request.']);

$cookie = 'auth_jeffersonwm_session';
$session = $_COOKIE[$cookie] ?? '';
if (!is_string($session) || !$session) reply(403, ['error'=>'Sign in as owner.']);
try {
    $auth = curl_init('https://auth.jeffersonwm.com/api/auth/status');
    curl_setopt_array($auth, [
        CURLOPT_COOKIE => $cookie.'='.rawurlencode($session),
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_FAILONERROR => true,
        CURLOPT_USERAGENT => 'JeffersonWM Widget/1.0',
    ]);
    $response = curl_exec($auth);
    if ($response === false) reply(503, ['error'=>'Account verification unavailable.']);
    $user = json_decode($response, true)['user'] ?? null;
    if (empty($user['isOwner']) || empty($user['isApproved']) || !empty($user['isBlocked']) || !empty($user['isDeleted'])) {
        reply(403, ['error'=>'Sign in as owner.']);
    }

    $config = json_decode(file_get_contents(dirname(__DIR__, 3).'/.jeffwm-private/feed-pins.json'), true);
    $db = new PDO('mysql:host=localhost;dbname='.$config['database'].';charset=utf8mb4',
        $config['user'], $config['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES=>false]);
    if ($method === 'GET' && ($_GET['view'] ?? '') === 'tickets') {
        $titles = require __DIR__.'/ticket-titles.php';
        $rows = $db->query("SELECT id, source, url, title, external_id, github_credit,
            CASE WHEN source='github' AND content LIKE '<p>%</p>%' THEN
            LEFT(SUBSTRING_INDEX(SUBSTRING(content,4),'</p>',1),256) END AS inferred_title
            FROM feed_items WHERE url LIKE 'https://github.com/%/issues/%'
            ORDER BY created_at DESC, id DESC");
        $events = [];
        foreach ($rows as $event) {
            if (!preg_match('~^https://github\\.com/([a-z0-9_.-]+/[a-z0-9_.-]+)/issues/([0-9]+)(?:[#?]|$)~i', $event['url'], $match)) continue;
            $key = strtolower($match[1]).'#'.$match[2];
            if (!isset($titles[$key]) && !empty($event['inferred_title'])) {
                $titles[$key] = html_entity_decode(strip_tags($event['inferred_title']), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }
            unset($event['inferred_title']);
            $event['id'] = (int)$event['id'];
            $event['ticket'] = $key;
            $events[] = $event;
        }
        reply(200, ['titles'=>$titles, 'events'=>$events]);
    }
    if ($method === 'POST') {
        $id = json_decode(file_get_contents('php://input'), true)['id'] ?? null;
        if (!is_int($id) || $id < 1) reply(400, ['error'=>'Invalid entry.']);
        $db->beginTransaction();
        $find = $db->prepare('SELECT pinned_at FROM feed_items f WHERE id=? AND EXISTS
            (SELECT 1 FROM feed_pin_history h WHERE h.entry_id=f.id) FOR UPDATE');
        $find->execute([$id]);
        $row = $find->fetch(PDO::FETCH_ASSOC);
        if (!$row) {
            $db->rollBack();
            reply(404, ['error'=>'This entry is no longer available.']);
        }
        if ($row['pinned_at'] === null) {
            $db->exec('UPDATE feed_items SET pinned_order=pinned_order+1 WHERE pinned_at IS NOT NULL AND pinned_order IS NOT NULL');
            $db->prepare('UPDATE feed_items SET pinned_order=1, pinned_at=UTC_TIMESTAMP() WHERE id=?')->execute([$id]);
        }
        $db->commit();
    }

    $rows = $db->query("SELECT h.entry_id AS id, COALESCE(f.title,h.title) AS title,
        f.id IS NULL AS removed, f.pinned_at IS NOT NULL AS pinned, f.pinned_order AS position,
        h.action, DATE_FORMAT(h.happened_utc,'%Y-%m-%dT%H:%i:%sZ') AS happened
        FROM feed_pin_history h LEFT JOIN feed_items f ON f.id=h.entry_id
        ORDER BY h.happened_utc DESC, h.event_id DESC");
    $entries = [];
    foreach ($rows as $row) {
        $id = (int)$row['id'];
        if (!isset($entries[$id])) {
            $entries[$id] = ['id'=>$id, 'title'=>$row['title'], 'removed'=>(bool)$row['removed'],
                'pinned'=>(bool)$row['pinned'], 'position'=>$row['position'], 'events'=>[]];
        }
        $entries[$id]['events'][] = ['action'=>$row['action'], 'date'=>$row['happened']];
    }
    reply(200, ['entries'=>array_values($entries)]);
} catch (Throwable $e) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    reply(503, ['error'=>'Pin history unavailable. Refresh and try again.']);
}
