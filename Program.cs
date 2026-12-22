using WordlePL.Data;
using Microsoft.EntityFrameworkCore;
using WordlePL;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers(); // Obsługa kontrolerów API
var connectionString = builder.Configuration.GetConnectionString("WordleDB"); // Pobiera dane potrzebne do połączenia z bazą

// Zarejestrowanie WordleDbContext i wskazanie, że ma używać PostgreSQL
builder.Services.AddDbContext<WordleDbContext>(options =>
    options.UseNpgsql(connectionString));

var app = builder.Build();

// Udostępnienie plików strony internetowej
app.UseDefaultFiles();
app.UseStaticFiles();
// Obsługa żądań kierowanych do kontrolerów API
app.MapControllers();

/* Tymczasowy import słownika
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider
        .GetRequiredService<WordleDbContext>();

    await WordImporter.ImportWords(context);
}


using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider
        .GetRequiredService<WordleDbContext>();

    await WordlePL.AnswerWordImporter.ImportWords(context);
}
*/

app.Run();
