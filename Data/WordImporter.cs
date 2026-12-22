
using Microsoft.EntityFrameworkCore;
using WordlePL.Data;
using WordlePL.Models;
using System.Text;
using System.Text.RegularExpressions;

namespace WordlePL
{
    public class WordImporter
    {
        public static async Task ImportWords(WordleDbContext context)
        {
            string filePath = @"E:\Pobrane\slowa.txt";

            if (!File.Exists(filePath))
            {
                Console.WriteLine("Nie znaleziono pliku!");
                return;
            }

            var existingWords = await context.ValidWords
                .Select(w => w.WordText)
                .ToHashSetAsync();

            var newWords = new List<ValidWord>();

            foreach (string line in File.ReadLines(filePath, Encoding.UTF8))
            {
                string word = line.Trim().ToUpperInvariant();

                // Dopuszczamy wyłącznie polskie litery
                if (!Regex.IsMatch(word, @"^[A-ZĄĆĘŁŃÓŚŹŻ]{3,8}$"))
                    continue;

                // Pomijamy słowa, które już są w bazie
                if (existingWords.Contains(word))
                    continue;

                newWords.Add(new ValidWord
                {
                    WordText = word,
                    Length = word.Length
                });

                existingWords.Add(word);
            }

            // Dodajemy słowa do bazy
            context.ValidWords.AddRange(newWords);

            await context.SaveChangesAsync();

            Console.WriteLine($"Dodano {newWords.Count} nowych słów!");
        }
    }
}