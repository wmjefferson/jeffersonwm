import mysql from 'mysql2/promise';

const host = process.env.JEFFERSONWM_WIDGET_DB_HOST || '143.95.39.115';
const port = Number(process.env.JEFFERSONWM_WIDGET_DB_PORT || 3306);
const user = process.env.JEFFERSONWM_WIDGET_DB_USER || 'jeffers4_admin';
const password = process.env.JEFFERSONWM_WIDGET_DB_PASSWORD || 'D3pt0fEduc@tion';
const database = process.env.JEFFERSONWM_WIDGET_DB_NAME || 'jeffers4_jeffwm_widget';

const items = [
  // Fruits
  ['apples', 'Apples', 'fruit', null, 8, 15, 11, 30],
  ['apricots', 'Apricots', 'fruit', null, 5, 10, 7, 15],
  ['blackberries', 'Blackberries', 'fruit', null, 6, 15, 10, 15],
  ['blueberries', 'Blueberries', 'fruit', null, 5, 15, 8, 31],
  ['cantaloupe', 'Cantaloupe', 'fruit', null, 6, 15, 10, 15],
  ['cherries', 'Cherries', 'fruit', null, 5, 1, 6, 30],
  ['figs', 'Figs', 'fruit', null, 6, 1, 10, 31],
  ['grapefruit', 'Grapefruit', 'fruit', null, 1, 1, 6, 15],
  ['grapes', 'Grapes', 'fruit', null, 8, 1, 11, 15],
  ['mandarins-tangerines', 'Mandarins & Tangerines', 'fruit', null, 11, 15, 4, 15],
  ['meyer-lemons', 'Meyer Lemons', 'fruit', null, 11, 15, 5, 1],
  ['navel-oranges', 'Navel Oranges', 'fruit', null, 11, 1, 5, 15],
  ['nectarines', 'Nectarines', 'fruit', null, 6, 1, 9, 20],
  ['peaches', 'Peaches', 'fruit', null, 6, 1, 9, 20],
  ['pears', 'Pears', 'fruit', null, 8, 15, 12, 15],
  ['persimmons', 'Persimmons', 'fruit', null, 10, 1, 12, 31],
  ['plums', 'Plums', 'fruit', null, 6, 15, 9, 30],
  ['pomegranates', 'Pomegranates', 'fruit', null, 9, 15, 12, 15],
  ['raspberries', 'Raspberries', 'fruit', null, 6, 15, 10, 31],
  ['strawberries', 'Strawberries', 'fruit', null, 3, 15, 10, 31],
  ['valencia-oranges', 'Valencia Oranges', 'fruit', null, 3, 15, 10, 15],
  ['watermelon', 'Watermelon', 'fruit', null, 6, 15, 9, 30],

  // Vegetables
  ['artichokes', 'Artichokes', 'vegetable', null, 3, 1, 5, 31],
  ['asparagus', 'Asparagus', 'vegetable', null, 2, 15, 5, 31],
  ['beets', 'Beets', 'vegetable', null, 9, 15, 5, 15],
  ['bell-peppers', 'Bell Peppers', 'vegetable', null, 7, 15, 11, 15],
  ['broccoli', 'Broccoli', 'vegetable', null, 10, 1, 4, 30],
  ['brussels-sprouts', 'Brussels Sprouts', 'vegetable', null, 9, 15, 2, 28],
  ['carrots', 'Carrots', 'vegetable', null, 10, 1, 5, 31],
  ['cauliflower', 'Cauliflower', 'vegetable', null, 10, 1, 4, 30],
  ['chili-peppers', 'Chili Peppers', 'vegetable', null, 7, 15, 11, 15],
  ['cucumbers', 'Cucumbers', 'vegetable', null, 6, 1, 10, 15],
  ['eggplant', 'Eggplant', 'vegetable', null, 7, 1, 10, 31],
  ['fava-beans', 'Fava Beans', 'vegetable', null, 4, 1, 6, 30],
  ['green-beans', 'Green Beans', 'vegetable', null, 6, 15, 10, 15],
  ['kale-collard-greens', 'Kale & Collard Greens', 'vegetable', null, 10, 1, 5, 15],
  ['sugar-snap-peas', 'Sugar Snap Peas', 'vegetable', null, 3, 15, 6, 15],
  ['sweet-corn', 'Sweet Corn', 'vegetable', null, 6, 15, 9, 30],
  ['sweet-potatoes', 'Sweet Potatoes', 'vegetable', null, 9, 1, 2, 15],
  ['tomatoes', 'Tomatoes', 'vegetable', null, 6, 15, 10, 31],
  ['winter-squash-pumpkins', 'Winter Squash & Pumpkins', 'vegetable', null, 9, 1, 1, 31],
  ['zucchini-summer-squash', 'Zucchini & Summer Squash', 'vegetable', null, 6, 1, 10, 15],

  // Sports
  ['college-basketball', 'College Basketball', 'sport', null, 11, 4, 4, 8],
  ['college-football', 'College Football', 'sport', null, 8, 24, 1, 20],
  ['formula-1', 'Formula 1', 'sport', null, 3, 1, 12, 8],
  ['formula-e', 'Formula E', 'sport', null, 12, 7, 7, 26],
  ['mlb', 'Major League Baseball', 'sport', null, 3, 28, 11, 3],
  ['mls', 'Major League Soccer', 'sport', null, 2, 22, 12, 7],
  ['nba', 'National Basketball Association', 'sport', null, 10, 22, 6, 22],
  ['nfl', 'National Football League', 'sport', null, 9, 5, 2, 15],
  ['nhl', 'National Hockey League', 'sport', null, 10, 8, 6, 25],
  ['nwsl', "National Women's Soccer League", 'sport', null, 3, 16, 11, 23],
  ['pga-tour', 'PGA Tour Golf', 'sport', null, 1, 4, 9, 1],
  ['premier-league', 'Premier League', 'sport', null, 8, 15, 5, 25],
  ['wnba', "Women's National Basketball Association", 'sport', null, 5, 14, 10, 20],

  // Sumo Tournaments (Bi-monthly Honbasho)
  ['sumo-january-basho', 'January Basho, Tokyo (Sumo)', 'sport', null, 1, 10, 1, 25],
  ['sumo-march-basho', 'March Basho, Osaka (Sumo)', 'sport', null, 3, 8, 3, 23],
  ['sumo-may-basho', 'May Basho, Tokyo (Sumo)', 'sport', null, 5, 10, 5, 25],
  ['sumo-july-basho', 'July Basho, Nagoya (Sumo)', 'sport', null, 7, 12, 7, 27],
  ['sumo-september-basho', 'September Basho, Tokyo (Sumo)', 'sport', null, 9, 13, 9, 28],
  ['sumo-november-basho', 'November Basho, Fukuoka (Sumo)', 'sport', null, 11, 8, 11, 23],

  // Tennis Tournaments (Grand Slams, Masters 1000, WTA 1000 & Cups)
  ['tennis-united-cup', 'United Cup (WTA/ATP)', 'sport', null, 1, 2, 1, 11],
  ['tennis-australian-open', 'Australian Open (WTA/ATP)', 'sport', null, 1, 12, 1, 26],
  ['tennis-qatar-open', 'Qatar Open (WTA)', 'sport', null, 2, 8, 2, 14],
  ['tennis-dubai-championships', 'Dubai Championships (WTA)', 'sport', null, 2, 15, 2, 21],
  ['tennis-indian-wells-open', 'Indian Wells Open (WTA/ATP)', 'sport', null, 3, 4, 3, 15],
  ['tennis-miami-open', 'Miami Open (WTA/ATP)', 'sport', null, 3, 17, 3, 29],
  ['tennis-monte-carlo-masters', 'Monte-Carlo Masters (ATP)', 'sport', null, 4, 5, 4, 12],
  ['tennis-madrid-open', 'Madrid Open (WTA/ATP)', 'sport', null, 4, 21, 5, 3],
  ['tennis-italian-open', 'Italian Open (WTA/ATP)', 'sport', null, 5, 5, 5, 17],
  ['tennis-french-open', 'Roland Garros (WTA/ATP)', 'sport', null, 5, 24, 6, 7],
  ['tennis-wimbledon', 'Wimbledon (WTA/ATP)', 'sport', null, 6, 29, 7, 12],
  ['tennis-hopman-cup', 'Hopman Cup (WTA/ATP)', 'sport', null, 7, 16, 7, 20],
  ['tennis-olympics', 'Olympics (WTA/ATP)', 'sport', null, 7, 26, 8, 11],
  ['tennis-canadian-open', 'Canadian Open (WTA/ATP)', 'sport', null, 8, 2, 8, 13],
  ['tennis-cincinnati-open', 'Cincinnati Open (WTA/ATP)', 'sport', null, 8, 13, 8, 23],
  ['tennis-us-open', 'US Open (WTA/ATP)', 'sport', null, 8, 31, 9, 13],
  ['tennis-billie-jean-king-cup', 'Billie Jean King Cup (WTA)', 'sport', null, 9, 22, 9, 27],
  ['tennis-laver-cup', 'Laver Cup (ATP)', 'sport', null, 9, 25, 9, 27],
  ['tennis-china-open', 'China Open (WTA/ATP)', 'sport', null, 9, 30, 10, 11],
  ['tennis-shanghai-masters', 'Shanghai Masters (ATP)', 'sport', null, 10, 7, 10, 18],
  ['tennis-wuhan-open', 'Wuhan Open (WTA)', 'sport', null, 10, 12, 10, 18],
  ['tennis-paris-masters', 'Paris Masters (ATP)', 'sport', null, 11, 2, 11, 8],
  ['tennis-wta-finals', 'WTA Finals (WTA)', 'sport', null, 11, 1, 11, 8],
  ['tennis-atp-finals', 'ATP Finals (ATP)', 'sport', null, 11, 10, 11, 17],
  ['tennis-davis-cup', 'Davis Cup (ATP)', 'sport', null, 11, 24, 11, 29],

  // PPA Pickleball Tour (Remaining 2026–2027 Non-Open Events)
  ['ppa-masters-2027', 'Carvana Pickleball Masters (PPA)', 'sport', 2027, 1, 11, 1, 17],
  ['ppa-mesa-cup-2027', 'Carvana Mesa Cup (PPA)', 'sport', 2027, 2, 15, 2, 21],
  ['ppa-greater-zion-cup-2027', 'Greater Zion Cup (PPA)', 'sport', 2027, 3, 22, 3, 28],
  ['ppa-players-championships-2027', 'Veolia Pickleball Players Championships (PPA)', 'sport', 2027, 4, 26, 5, 2],
  ['ppa-finals-2027', 'PPA Finals (PPA)', 'sport', 2027, 5, 10, 5, 16],

  // US Government Fiscal Year (1-week windows)
  ['fiscal-year-start', 'Fiscal Year Start', 'civic', null, 10, 1, 10, 7],
  ['fiscal-year-end', 'Fiscal Year End', 'civic', null, 9, 24, 9, 30],

  // Major US Holidays (Single-day exact dates)
  ['holiday-new-years-day', "New Year's Day", 'holiday', null, 1, 1, 1, 1],
  ['holiday-mlk-day', 'Martin Luther King Jr. Day', 'holiday', null, 1, 19, 1, 19],
  ['holiday-groundhog-day', 'Groundhog Day', 'holiday', null, 2, 2, 2, 2],
  ['holiday-valentines-day', "Valentine's Day", 'holiday', null, 2, 14, 2, 14],
  ['holiday-presidents-day', "Presidents' Day", 'holiday', null, 2, 16, 2, 16],
  ['holiday-st-patricks-day', "St. Patrick's Day", 'holiday', null, 3, 17, 3, 17],
  ['holiday-easter', 'Easter', 'holiday', null, 4, 5, 4, 5],
  ['holiday-earth-day', 'Earth Day', 'holiday', null, 4, 22, 4, 22],
  ['holiday-mothers-day', "Mother's Day", 'holiday', null, 5, 10, 5, 10],
  ['holiday-memorial-day', 'Memorial Day', 'holiday', null, 5, 25, 5, 25],
  ['holiday-fathers-day', "Father's Day", 'holiday', null, 6, 21, 6, 21],
  ['holiday-juneteenth', 'Juneteenth', 'holiday', null, 6, 19, 6, 19],
  ['holiday-independence-day', 'Independence Day', 'holiday', null, 7, 4, 7, 4],
  ['holiday-labor-day', 'Labor Day', 'holiday', null, 9, 7, 9, 7],
  ['holiday-halloween', 'Halloween', 'holiday', null, 10, 31, 10, 31],
  ['holiday-veterans-day', 'Veterans Day', 'holiday', null, 11, 11, 11, 11],
  ['holiday-thanksgiving', 'Thanksgiving', 'holiday', null, 11, 26, 11, 26],
  ['holiday-christmas', 'Christmas', 'holiday', null, 12, 25, 12, 25],
  ['holiday-new-years-eve', "New Year's Eve", 'holiday', null, 12, 31, 12, 31],

  // Year-specific observances
  ['holiday-friday-the-13th-2026', 'Friday the 13th', 'holiday', 2026, 11, 13, 11, 13],
  ['holiday-friday-the-13th-2027', 'Friday the 13th', 'holiday', 2027, 8, 13, 8, 13],
  ['holiday-friday-the-13th-2028', 'Friday the 13th', 'holiday', 2028, 10, 13, 10, 13],

  // Solar & Lunar Eclipses (2027–2028)
  ['eclipse-solar-2027-02-06', 'Annular Solar Eclipse', 'eclipse', 2027, 2, 6, 2, 6],
  ['eclipse-lunar-2027-02-20', 'Penumbral Lunar Eclipse', 'eclipse', 2027, 2, 20, 2, 20],
  ['eclipse-lunar-2027-07-18', 'Penumbral Lunar Eclipse', 'eclipse', 2027, 7, 18, 7, 18],
  ['eclipse-solar-2027-08-02', 'Total Solar Eclipse', 'eclipse', 2027, 8, 2, 8, 2],
  ['eclipse-lunar-2027-08-17', 'Penumbral Lunar Eclipse', 'eclipse', 2027, 8, 17, 8, 17],
  ['eclipse-lunar-2028-01-12', 'Partial Lunar Eclipse', 'eclipse', 2028, 1, 12, 1, 12],
  ['eclipse-solar-2028-01-26', 'Annular Solar Eclipse', 'eclipse', 2028, 1, 26, 1, 26],
  ['eclipse-lunar-2028-07-06', 'Partial Lunar Eclipse', 'eclipse', 2028, 7, 6, 7, 6],
  ['eclipse-solar-2028-07-22', 'Total Solar Eclipse', 'eclipse', 2028, 7, 22, 7, 22],
  ['eclipse-lunar-2028-12-31', 'Total Lunar Eclipse', 'eclipse', 2028, 12, 31, 12, 31],

  // 12 Zodiac Signs (Traditional Solar Dates)
  ['zodiac-aries', 'Aries', 'zodiac', null, 3, 21, 4, 19],
  ['zodiac-taurus', 'Taurus', 'zodiac', null, 4, 20, 5, 20],
  ['zodiac-gemini', 'Gemini', 'zodiac', null, 5, 21, 6, 20],
  ['zodiac-cancer', 'Cancer', 'zodiac', null, 6, 21, 7, 22],
  ['zodiac-leo', 'Leo', 'zodiac', null, 7, 23, 8, 22],
  ['zodiac-virgo', 'Virgo', 'zodiac', null, 8, 23, 9, 22],
  ['zodiac-libra', 'Libra', 'zodiac', null, 9, 23, 10, 22],
  ['zodiac-scorpio', 'Scorpio', 'zodiac', null, 10, 23, 11, 21],
  ['zodiac-sagittarius', 'Sagittarius', 'zodiac', null, 11, 22, 12, 21],
  ['zodiac-capricorn', 'Capricorn', 'zodiac', null, 12, 22, 1, 19],
  ['zodiac-aquarius', 'Aquarius', 'zodiac', null, 1, 20, 2, 18],
  ['zodiac-pisces', 'Pisces', 'zodiac', null, 2, 19, 3, 20],
];

async function main() {
  console.log(`Connecting to ${database} on ${host}:${port}...`);
  const conn = await mysql.createConnection({ host, port, user, password, database, connectTimeout: 10000 });

  for (const table of ['scallions_items', 'scallion_items']) {
    console.log(`Creating table ${table} if not exists...`);
    await conn.query(`
      CREATE TABLE IF NOT EXISTS ${table} (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        category ENUM('fruit', 'vegetable', 'sport', 'holiday', 'civic', 'zodiac', 'moon', 'eclipse', 'other') NOT NULL,
        year SMALLINT NULL,
        start_month TINYINT NOT NULL,
        start_day TINYINT NOT NULL,
        end_month TINYINT NOT NULL,
        end_day TINYINT NOT NULL,
        end_year SMALLINT NULL,
        lead_in_days SMALLINT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_category (category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Ensure enum category includes new categories
    await conn.query(`
      ALTER TABLE ${table}
      MODIFY COLUMN category ENUM('fruit', 'vegetable', 'sport', 'holiday', 'civic', 'zodiac', 'moon', 'eclipse', 'other') NOT NULL;
    `);

    // Ensure optional year, end_year, and lead_in_days columns exist
    const [yearCols] = await conn.query(`SHOW COLUMNS FROM ${table} LIKE 'year'`);
    if (!Array.isArray(yearCols) || yearCols.length === 0) {
      await conn.query(`ALTER TABLE ${table} ADD COLUMN year SMALLINT NULL AFTER category;`);
    }
    const [endYearCols] = await conn.query(`SHOW COLUMNS FROM ${table} LIKE 'end_year'`);
    if (!Array.isArray(endYearCols) || endYearCols.length === 0) {
      await conn.query(`ALTER TABLE ${table} ADD COLUMN end_year SMALLINT NULL AFTER end_day;`);
    }
    const [leadInCols] = await conn.query(`SHOW COLUMNS FROM ${table} LIKE 'lead_in_days'`);
    if (!Array.isArray(leadInCols) || leadInCols.length === 0) {
      await conn.query(`ALTER TABLE ${table} ADD COLUMN lead_in_days SMALLINT NULL AFTER end_year;`);
    }

    const itemsWithMeta = items.map((row) => [...row, row[3], row[2] === 'eclipse' ? 3 : null]);

    console.log(`Inserting/updating ${itemsWithMeta.length} items into ${table}...`);
    const insertSql = `
      INSERT INTO ${table} (id, name, category, year, start_month, start_day, end_month, end_day, end_year, lead_in_days)
      VALUES ?
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        category = VALUES(category),
        year = VALUES(year),
        start_month = VALUES(start_month),
        start_day = VALUES(start_day),
        end_month = VALUES(end_month),
        end_day = VALUES(end_day),
        end_year = VALUES(end_year),
        lead_in_days = COALESCE(lead_in_days, VALUES(lead_in_days));
    `;
    await conn.query(insertSql, [itemsWithMeta]);

    const [[{ count }]] = await conn.query(`SELECT COUNT(*) AS count FROM ${table}`);
    console.log(`Success! Total items in ${table} table: ${count}`);
  }

  await conn.end();
}

main().catch((err) => {
  console.error('Failed to init widget db table:', err);
  process.exit(1);
});
