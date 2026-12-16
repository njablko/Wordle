using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WordlePL.Data;

namespace WordlePL.Controllers;

// Informuje ASP.NET Core, że jest to kontroler API.
[ApiController]

// Adres kontrolera będzie zaczynał się od /api/words.
[Route("api/[controller]")]
public class WordsPLController : ControllerBase
{
    // Pole przechowujące dostęp do bazy danych.
    private readonly WordleDbContext _context;

    // Konstruktor otrzymuje WordleDbContext przez Dependency Injection.
    public WordsPLController(WordleDbContext context)
    {
        _context = context;
    }

    // Obsługuje zapytanie GET /api/words.
    [HttpGet]
    public async Task<IActionResult> GetWords()
    {
        // Pobiera aktywne słowa z bazy danych.
        var words = await _context.Words
            .Where(w => w.IsActive)
            .ToListAsync();

        // Zwraca pobrane słowa jako odpowiedź JSON.
        return Ok(words);
    }
}
