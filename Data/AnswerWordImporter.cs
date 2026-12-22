
using Microsoft.EntityFrameworkCore;
using WordlePL.Data;
using WordlePL.Models;
using System.Text;
using System.Text.RegularExpressions;

namespace WordlePL
{
    public class AnswerWordImporter
    {
        public static async Task ImportWords(WordleDbContext context)
        {
            string filePath = @"E:\Pobrane\words.tsv";

            if (!File.Exists(filePath))
            {
                Console.WriteLine("Nie znaleziono pliku words.tsv!");
                return;
            }

            // Pobiera słowa, które już istnieją w Words
            var existingWords = await context.Words
                .Select(w => w.WordText)
                .ToHashSetAsync();

            // Pobiera słowa dopuszczalne z ValidWords
            var validWords = await context.ValidWords
                .Select(w => w.WordText)
                .ToHashSetAsync();

            var newWords = new List<Word>();

            // Pomija pierwszy wiersz z nazwami kolumn
            foreach (string line in File.ReadLines(filePath, Encoding.UTF8).Skip(1))
            {
                // Kolumny są oddzielone tabulatorami
                string[] columns = line.Split('\t');

                if (columns.Length < 2)
                    continue;

                // Pobiera wyłącznie kolumnę lemma
                string word = columns[1].Trim().ToUpperInvariant();

                // Sprawdza długość i polskie litery
                if (!Regex.IsMatch(word, @"^[A-ZĄĆĘŁŃÓŚŹŻ]{3,8}$"))
                    continue;

                // Sprawdza, czy słowo istnieje w ValidWords
                if (!validWords.Contains(word))
                    continue;

                // Nie dodaje istniejących słów
                if (existingWords.Contains(word))
                    continue;

                newWords.Add(new Word
                {
                    WordText = word,
                    Length = word.Length,
                    IsActive = true
                });

                existingWords.Add(word);
            }

            // Dodaje nowe słowa do tabeli Words
            context.Words.AddRange(newWords);

            await context.SaveChangesAsync();

            Console.WriteLine($"Dodano {newWords.Count} nowych haseł!");

            // Podsumowanie według długości
            foreach (int length in Enumerable.Range(3, 6))
            {
                int count = newWords.Count(w => w.Length == length);
                Console.WriteLine($"{length} liter: {count}");
            }
        }
    }
}
