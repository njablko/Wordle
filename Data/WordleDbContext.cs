using Microsoft.EntityFrameworkCore;
using WordlePL.Models;

namespace WordlePL.Data
{
    public class WordleDbContext : DbContext
    {
        public WordleDbContext(DbContextOptions<WordleDbContext> options)
            : base(options)
        {
        }

        // Tabela ze słowami do losowania
        public DbSet<Word> Words { get; set; }

        // Tabela ze słowami do sprawdzania odpowiedzi
        public DbSet<ValidWord> ValidWords { get; set; }
        public DbSet<GameStatistics> GameStatistics { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Word>(entity =>
            {
                entity.ToTable("words");

                entity.Property(w => w.Id).HasColumnName("id");
                entity.Property(w => w.WordText).HasColumnName("word");
                entity.Property(w => w.Length).HasColumnName("length");
                entity.Property(w => w.IsActive).HasColumnName("isactive");
            });

            modelBuilder.Entity<ValidWord>(entity =>
            {
                entity.ToTable("ValidWords");

                entity.Property(w => w.Id).HasColumnName("id");
                entity.Property(w => w.WordText).HasColumnName("word");
                entity.Property(w => w.Length).HasColumnName("length");
            });
        }
    }
}