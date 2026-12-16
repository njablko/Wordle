using WordlePL.Data;
using Microsoft.EntityFrameworkCore;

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

app.Run();
