using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Collections.Concurrent;
using WordlePL.Data;
using System.Text.Json.Serialization;

namespace WordlePL.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GameController : ControllerBase
{
    // Dostęp do bazy danych
    private readonly WordleDbContext _context;

    // Przechowuje słowa przypisane do rozpoczętych gier
    private static readonly ConcurrentDictionary<Guid, string> Games = new();

    public GameController(WordleDbContext context)
    {
        _context = context;
    }

    // Rozpoczęcie nowej gry
    [HttpPost("new")]
    public async Task<IActionResult> NewGame([FromBody] NewGameRequest request)
    {
        if (request.Length < 3 || request.Length > 8)
        {
            return BadRequest(new
            {
                message = "Długość słowa musi wynosić od 3 do 8 liter."
            });
        }

        var words = await _context.Words
            .Where(w => w.IsActive && w.Length == request.Length)
            .Select(w => w.WordText)
            .ToListAsync();

        if (words.Count == 0)
        {
            return StatusCode(500, new
            {
                message = $"Brak aktywnych słów {request.Length}-literowych w bazie."
            });
        }

        string secretWord = words[Random.Shared.Next(words.Count)];

        Guid gameId = Guid.NewGuid();

        Games[gameId] = secretWord;

        Console.WriteLine($"Utworzono grę: {gameId}");
        Console.WriteLine($"Długość słowa: {request.Length}");
        Console.WriteLine($"Liczba gier: {Games.Count}");

        return Ok(new
        {
            gameId = gameId,
            length = request.Length
        });
    }

    
    // Sprawdzanie słowa gracza
    [HttpPost("check")]
    public async Task<IActionResult> CheckWord([FromBody] GuessRequest request)
    {
        Console.WriteLine($"Otrzymane GameId: {request.GameId}");
        Console.WriteLine($"Liczba gier na serwerze: {Games.Count}");

        // Sprawdza, czy gra istnieje
        if (!Games.TryGetValue(request.GameId, out string? secretWord))
        {
            return BadRequest(new
            {
                message = "Nie znaleziono gry. Rozpocznij nową grę."
            });
        }

        // Zamienia wpisane słowo na wielkie litery
        string guess = request.Guess.Trim().ToUpperInvariant();

        // Sprawdza długość słowa
        if (guess.Length != secretWord.Length)
        {
            return BadRequest(new
            {
                message = $"Słowo musi mieć {secretWord.Length} liter."
            });
        }

        // Sprawdza, czy słowo istnieje w tabeli ValidWords
        bool isValidWord = await _context.ValidWords
            .AnyAsync(w => w.WordText == guess && w.Length == guess.Length);

        Console.WriteLine($"Sprawdzane słowo: {guess}");
        Console.WriteLine($"Długość: {guess.Length}");
        Console.WriteLine($"Czy znaleziono: {isValidWord}");

        if (!isValidWord)
        {
            return BadRequest(new
            {
                message = "Tego słowa nie ma w słowniku!"
            });
        }

        // Tablica statusów liter
        string[] statuses = Enumerable.Repeat("absent", guess.Length).ToArray();

        // Rozbija wylosowane słowo na pojedyncze litery
        char[] targetLetters = secretWord.ToCharArray();

        // Zapamiętuje, które litery zostały już wykorzystane
        bool[] used = new bool[guess.Length];

        // Szuka liter na właściwych pozycjach
        for (int i = 0; i < guess.Length; i++)
        {
            if (guess[i] == targetLetters[i])
            {
                statuses[i] = "correct";
                used[i] = true;
            }
        }

        // Szuka liter na innych pozycjach
        for (int i = 0; i < guess.Length; i++)
        {
            if (statuses[i] == "correct")
                continue;

            for (int j = 0; j < targetLetters.Length; j++)
            {
                if (!used[j] && guess[i] == targetLetters[j])
                {
                    statuses[i] = "present";
                    used[j] = true;
                    break;
                }
            }
        }

        // Sprawdza, czy gracz odgadł całe słowo
        bool isWin = guess == secretWord;

        // Zwraca wynik do JavaScriptu
        return Ok(new
        {
            isWin = isWin,
            statuses = statuses,

            targetWord = (isWin || request.IsLastAttempt)
                ? secretWord
                : null
        });
    }

}

// Dane otrzymywane
public class GuessRequest
{
    [JsonPropertyName("gameId")]
    public Guid GameId { get; set; }

    [JsonPropertyName("guess")]
    public string Guess { get; set; } = "";

    [JsonPropertyName("isLastAttempt")]
    public bool IsLastAttempt { get; set; }
}

public class NewGameRequest
{
    [JsonPropertyName("length")]
    public int Length { get; set; }
}