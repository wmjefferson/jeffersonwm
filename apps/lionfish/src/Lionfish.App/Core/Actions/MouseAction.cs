using System.Threading;
using System.Threading.Tasks;

namespace Lionfish.Core.Actions;

public enum MouseButton
{
    Left,
    Right,
    Middle,
    DoubleLeft
}

public class MouseAction : IAction
{
    public MouseButton Button { get; set; } = MouseButton.Left;
    public bool HoldWhilePressed { get; set; }

    public string DisplayName => Button switch
    {
        MouseButton.Left => HoldWhilePressed ? "Mouse: Left Click (Hold)" : "Mouse: Left Click",
        MouseButton.Right => HoldWhilePressed ? "Mouse: Right Click (Hold)" : "Mouse: Right Click",
        MouseButton.Middle => HoldWhilePressed ? "Mouse: Middle Click (Hold)" : "Mouse: Middle Click",
        MouseButton.DoubleLeft => "Mouse: Double Left Click",
        _ => $"Mouse: {Button}"
    };

    public string Description => $"Simulates mouse button: {DisplayName}";
    public ActionType Type => ActionType.Mouse;

    public Task ExecuteAsync(CancellationToken cancellationToken = default)
    {
        InputSimulator.SendMouseClick(Button);
        return Task.CompletedTask;
    }
}
