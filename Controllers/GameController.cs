using Microsoft.AspNetCore.Mvc;

namespace WordlePL.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GameController : ControllerBase
{
    private const string SecretWord = "KOT";

    [HttpPost("check")]
    public IActionResult CheckWord([FromBody] GuessRequest request)
    {
        string guess = request.Guess.ToUpper();

        if (guess.Length != 3)
        {
            return BadRequest(new
            {
                message = "Słowo musi mieć 3 litery."
            });
        }

        bool isWin = guess == SecretWord;

        return Ok(new
        {
            isWin = isWin
        });
    }
}

public class GuessRequest
{
    public string Guess { get; set; } = "";
}