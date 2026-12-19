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
    public async Task<IActionResult> NewGame()
    {
        // Pobieramy aktywne słowa trzy-literowe
        var words = await _context.Words
            .Where(w => w.IsActive && w.Length == 3)
            .Select(w => w.WordText)
            .ToListAsync();

        // Sprawdza, czy istnieją słowa do losowania
        if (words.Count == 0)
        {
            return StatusCode(500, new
            {
                message = "Brak aktywnych słów trzy-literowych w bazie."
            });
        }

        // Losuje słowo
        string secretWord = words[Random.Shared.Next(words.Count)];

        // Tworzyy identyfikator gry
        Guid gameId = Guid.NewGuid();

        // Zapisuje wylosowane słowo
        Games[gameId] = secretWord;
        Console.WriteLine($"Utworzono grę: {gameId}");
    Console.WriteLine($"Liczba gier: {Games.Count}");

        // Zwraca identyfikator gry
        return Ok(new
        {
            gameId = gameId,
            length = 3
        });
    }

    // Sprawdzanie słowa gracza
    [HttpPost("check")]
    public IActionResult CheckWord([FromBody] GuessRequest request)
    {
        Console.WriteLine($"Otrzymane GameId: {request.GameId}");
        Console.WriteLine($"Liczba gier na serwerze: {Games.Count}");
        // Sprawdza czy gra istnieje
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
        if (guess.Length != 3)
        {
            return BadRequest(new
            {
                message = "Słowo musi mieć 3 litery."
            });
        }

         // Tablica statusów dla trzech liter
        string[] statuses = { "absent", "absent", "absent" };

        // Rozbija wylosowane słowo na pojedyncze litery
        char[] targetLetters = secretWord.ToCharArray();

        // Zapamiętuje, które litery zostały już wykorzystane
        bool[] used = new bool[3];

        // Szuka liter na właściwych pozycjach
        for (int i = 0; i < 3; i++)
        {
            if (guess[i] == targetLetters[i])
            {
                statuses[i] = "correct";
                used[i] = true;
            }
        }

        // Szuka liter, które są w słowie,
        // ale znajdują się na innych pozycjach
        for (int i = 0; i < 3; i++)
        {
            if (statuses[i] == "correct")
                continue;

            for (int j = 0; j < 3; j++)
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

            // Ujawnia hasło po wygranej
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
