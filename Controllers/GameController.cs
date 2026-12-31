
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json.Serialization;
using WordlePL.Data;
using WordlePL.Models;

namespace WordlePL.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GameController : ControllerBase
{
    private readonly WordleDbContext _context;

    // Informacje o rozpoczętych grach
    private static readonly ConcurrentDictionary<Guid, GameSession> Games = new();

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

        // Zapamiętujemy konto, które rozpoczęło grę.
        string? userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        Games[gameId] = new GameSession
        {
            SecretWord = secretWord,
            UserId = userId
        };

        Console.WriteLine($"Utworzono grę: {gameId}");
        Console.WriteLine($"Długość słowa: {request.Length}");

        return Ok(new
        {
            gameId = gameId,
            length = request.Length
        });
    }

    // Sprawdzanie słowa
    [HttpPost("check")]
    public async Task<IActionResult> CheckWord([FromBody] GuessRequest request)
    {
        if (!Games.TryGetValue(request.GameId, out GameSession? game))
        {
            return BadRequest(new
            {
                message = "Nie znaleziono gry. Rozpocznij nową grę."
            });
        }

        string guess = (request.Guess ?? "").Trim().ToUpperInvariant();

        if (guess.Length != game.SecretWord.Length)
        {
            return BadRequest(new
            {
                message = $"Słowo musi mieć {game.SecretWord.Length} liter."
            });
        }

        // Sprawdzamy, czy słowo znajduje się w słowniku.
        bool isValidWord = await _context.ValidWords
            .AnyAsync(w => w.WordText == guess && w.Length == guess.Length);

        if (!isValidWord)
        {
            return BadRequest(new
            {
                message = "Tego słowa nie ma w słowniku!"
            });
        }

        string[] statuses;
        bool isWin;
        bool isGameOver;
        bool alreadyFinished;

        // Zabezpieczenie przed równoczesnym i wielokrotnym
        // rozliczeniem tej samej gry.
        lock (game.Lock)
        {
            if (game.Completed)
            {
                alreadyFinished = true;
                statuses = Array.Empty<string>();
                isWin = false;
                isGameOver = true;
            }
            else
            {
                alreadyFinished = false;
                game.Attempts++;

                string secretWord = game.SecretWord;

                statuses = Enumerable
                    .Repeat("absent", guess.Length)
                    .ToArray();

                char[] targetLetters = secretWord.ToCharArray();
                bool[] used = new bool[guess.Length];

                // Najpierw poprawne pozycje.
                for (int i = 0; i < guess.Length; i++)
                {
                    if (guess[i] == targetLetters[i])
                    {
                        statuses[i] = "correct";
                        used[i] = true;
                    }
                }

                // Następnie litery na innych pozycjach.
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

                isWin = guess == secretWord;

                // Serwer sam pilnuje limitu sześciu prób.
                isGameOver = isWin || game.Attempts >= 6;

                if (isGameOver)
                {
                    game.Completed = true;
                }
            }
        }

        if (alreadyFinished)
        {
            return BadRequest(new
            {
                message = "Ta gra została już zakończona."
            });
        }

        // Gra zakończona – zapisujemy wynik zalogowanego gracza.
        if (isGameOver)
        {
            Games.TryRemove(request.GameId, out _);

            if (!string.IsNullOrEmpty(game.UserId))
            {
                await SaveGameStatistics(game.UserId, isWin);
            }
        }

        return Ok(new
        {
            isWin = isWin,
            isGameOver = isGameOver,
            statuses = statuses,
            targetWord = isGameOver ? game.SecretWord : null
        });
    }

    // Zapisywanie statystyk użytkownika
    private async Task SaveGameStatistics(string userId, bool isWin)
    {
        var statistics = await _context.GameStatistics
            .SingleOrDefaultAsync(s => s.UserId == userId);

        if (statistics == null)
        {
            statistics = new GameStatistics
            {
                UserId = userId
            };

            _context.GameStatistics.Add(statistics);
        }

        statistics.GamesPlayed++;

        if (isWin)
        {
            statistics.GamesWon++;
            statistics.CurrentStreak++;

            if (statistics.CurrentStreak > statistics.BestStreak)
            {
                statistics.BestStreak = statistics.CurrentStreak;
            }
        }
        else
        {
            statistics.CurrentStreak = 0;
        }

        await _context.SaveChangesAsync();
    }

    // Pobieranie statystyk zalogowanego użytkownika
    [HttpGet("statistics")]
    public async Task<IActionResult> GetStatistics()
    {
        string? userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrEmpty(userId))
        {
            return Unauthorized();
        }

        var statistics = await _context.GameStatistics
            .SingleOrDefaultAsync(s => s.UserId == userId);

        if (statistics == null)
        {
            return Ok(new
            {
                gamesPlayed = 0,
                gamesWon = 0,
                currentStreak = 0,
                bestStreak = 0
            });
        }

        return Ok(new
        {
            gamesPlayed = statistics.GamesPlayed,
            gamesWon = statistics.GamesWon,
            currentStreak = statistics.CurrentStreak,
            bestStreak = statistics.BestStreak
        });
    }

    // Dane przechowywane podczas jednej gry
    private class GameSession
    {
        public string SecretWord { get; set; } = "";
        public string? UserId { get; set; }
        public int Attempts { get; set; }
        public bool Completed { get; set; }
        public object Lock { get; } = new();
    }
}

// Dane otrzymywane z JavaScriptu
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
