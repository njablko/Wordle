namespace WordlePL.Models
{
    public class Word
    {
        public int Id { get; set; }
        public string WordText { get; set; } = "";
        public int Length { get; set; }
        public bool IsActive { get; set; } = true;
    }
}