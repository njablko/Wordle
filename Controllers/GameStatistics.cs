namespace WordlePL.Models
{
    public class GameStatistics
    {
        public int Id { get; set; }

        public string UserId { get; set; } = "";

        public int GamesPlayed { get; set; }

        public int GamesWon { get; set; }

        public int CurrentStreak { get; set; }

        public int BestStreak { get; set; }
    }
}
