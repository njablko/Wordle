using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace WordlePL.Migrations.WordleDb;

/// <inheritdoc />
public partial class _20261231003642_AddGameStatistics : Migration
{
    /// <inheritdoc />
    
protected override void Up(MigrationBuilder migrationBuilder)
{
    migrationBuilder.CreateTable(
        name: "GameStatistics",
        columns: table => new
        {
            Id = table.Column<int>(type: "integer", nullable: false)
                .Annotation("Npgsql:ValueGenerationStrategy",
                    NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),

            UserId = table.Column<string>(type: "text", nullable: false),

            GamesPlayed = table.Column<int>(type: "integer", nullable: false),

            GamesWon = table.Column<int>(type: "integer", nullable: false),

            CurrentStreak = table.Column<int>(type: "integer", nullable: false),

            BestStreak = table.Column<int>(type: "integer", nullable: false)
        },
        constraints: table =>
        {
            table.PrimaryKey("PK_GameStatistics", x => x.Id);
        });
}

protected override void Down(MigrationBuilder migrationBuilder)
{
    migrationBuilder.DropTable(
        name: "GameStatistics");
}

}
