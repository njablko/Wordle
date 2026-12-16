using Microsoft.EntityFrameworkCore;
using WordlePL.Models;

namespace WordlePL.Data
{
    // Klasa do komunikacji aplikacji z bazą danych.
    // DbContext jest podstawową klasą w Entity Framework Core, która reprezentuje sesję z bazą danych
    public class WordleDbContext : DbContext
    {
        // Konfiguracja połączenia z bazą danych
        // base(options) przekazuje konfigurację połączenia do klasy DbContext
        public WordleDbContext(DbContextOptions<WordleDbContext> options) : base(options)
        {
        }

        // DbSet reprezentuje tabelę Words w bazie danych
        public DbSet<Word> Words { get; set; }

        // Konfiguracja mapowania właściwości C# na kolumny SQL.
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Word>(entity =>
            {
                // Wskazuje nazwę tabeli w PostgreSQL.
                entity.ToTable("words");

                 // Mapowanie właściwości C# na nazwy kolumn w bazie
                entity.Property(w => w.Id).HasColumnName("id");
                entity.Property(w => w.WordText).HasColumnName("word");
                entity.Property(w => w.Length).HasColumnName("length");
                entity.Property(w => w.IsActive).HasColumnName("isactive");
            });
        }
    }
}