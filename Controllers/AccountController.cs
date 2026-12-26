using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using System.Security.Claims;
using WordlePL.Models;

namespace WordlePL.Controllers
{
    [ApiController]
    [Route("api/account")]
    public class AccountController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;

        private readonly ILogger<AccountController> _logger;

        public AccountController(
            UserManager<ApplicationUser> userManager,
            SignInManager<ApplicationUser> signInManager,
            ILogger<AccountController> logger)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _logger = logger;
        }

        // REJESTRACJA
        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<IActionResult> Register(RegisterRequest request)
        {
            var user = new ApplicationUser
            {
                UserName = request.Email,
                Email = request.Email
            };

            var result = await _userManager.CreateAsync(user, request.Password);

            if (!result.Succeeded)
            {
                return BadRequest(new
                {
                    errors = result.Errors.Select(e => e.Description)
                });
            }

            await _signInManager.SignInAsync(user, isPersistent: true);

            return Ok(new { message = "Konto zostało utworzone!" });
        }

        // LOGOWANIE EMAIL + HASŁO
        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login(LoginRequest request)
        {
            var result = await _signInManager.PasswordSignInAsync(
                request.Email,
                request.Password,
                isPersistent: true,
                lockoutOnFailure: true
            );

            if (!result.Succeeded)
            {
                return Unauthorized(new
                {
                    message = "Nieprawidłowy email lub hasło."
                });
            }

            return Ok(new { message = "Zalogowano pomyślnie!" });
        }

        // ROZPOCZĘCIE LOGOWANIA GOOGLE
        [HttpGet("google")]
        [AllowAnonymous]
        public IActionResult GoogleLogin()
        {
            var redirectUrl = Url.Action(nameof(GoogleCallback));

            var properties =
                _signInManager.ConfigureExternalAuthenticationProperties(
                    "Google",
                    redirectUrl
                );

            return Challenge(properties, "Google");
        }

        [HttpGet("google-callback")]
        [AllowAnonymous]
        public async Task<IActionResult> GoogleCallback()
        {
            _logger.LogInformation("GoogleCallback: rozpoczęto obsługę logowania.");

            var authResult = await HttpContext.AuthenticateAsync(
                IdentityConstants.ExternalScheme
            );

            Console.WriteLine("EXTERNAL AUTH:");
            Console.WriteLine($"Succeeded: {authResult.Succeeded}");
            Console.WriteLine($"Ticket: {authResult.Ticket != null}");
            Console.WriteLine($"Principal: {authResult.Principal != null}");
            Console.WriteLine($"Failure: {authResult.Failure?.Message ?? "brak"}");

            var info = await _signInManager.GetExternalLoginInfoAsync();

            Console.WriteLine("EXTERNAL LOGIN INFO:");
            Console.WriteLine($"Info null: {info == null}");

            if (info != null)
            {
                Console.WriteLine($"Login Provider: {info.LoginProvider}");
                Console.WriteLine($"Provider Key: {info.ProviderKey}");
                Console.WriteLine($"Email: {info.Principal.FindFirst(
                    System.Security.Claims.ClaimTypes.Email)?.Value}");
            }

            if (info == null)
            {
                _logger.LogError("GoogleCallback: GetExternalLoginInfoAsync zwróciło null.");
                return Redirect("/?googleLogin=failed");
            }

            _logger.LogInformation(
                "GoogleCallback: otrzymano dane dostawcy {Provider}.",
                info.LoginProvider
            );

            var result = await _signInManager.ExternalLoginSignInAsync(
                info.LoginProvider,
                info.ProviderKey,
                isPersistent: true
            );

            if (result.Succeeded)
            {
                _logger.LogInformation("GoogleCallback: istniejący użytkownik zalogowany.");
                return Redirect("/");
            }

            var email = info.Principal.FindFirstValue(ClaimTypes.Email);

            if (string.IsNullOrEmpty(email))
            {
                _logger.LogError("GoogleCallback: Google nie przekazało adresu email.");
                return Redirect("/?googleLogin=failed");
            }

            _logger.LogInformation("GoogleCallback: otrzymano email {Email}.", email);

            var user = await _userManager.FindByEmailAsync(email);

            if (user == null)
            {
                user = new ApplicationUser
                {
                    UserName = email,
                    Email = email,
                    EmailConfirmed = true
                };

                var createResult = await _userManager.CreateAsync(user);

                if (!createResult.Succeeded)
                {
                    foreach (var error in createResult.Errors)
                    {
                        _logger.LogError(
                            "GoogleCallback: błąd tworzenia użytkownika: {Error}",
                            error.Description
                        );
                    }

                    return Redirect("/?googleLogin=failed");
                }

                _logger.LogInformation("GoogleCallback: utworzono nowego użytkownika.");
            }

            var addLoginResult = await _userManager.AddLoginAsync(user, info);

            if (!addLoginResult.Succeeded)
            {
                foreach (var error in addLoginResult.Errors)
                {
                    _logger.LogError(
                        "GoogleCallback: błąd AddLoginAsync: {Error}",
                        error.Description
                    );
                }

                return Redirect("/?googleLogin=failed");
            }

            await _signInManager.SignInAsync(user, isPersistent: true);

            _logger.LogInformation("GoogleCallback: logowanie zakończone sukcesem.");

            return Redirect("/");
        }

        // SPRAWDZENIE ZALOGOWANEGO UŻYTKOWNIKA
        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> Me()
        {
            var user = await _userManager.GetUserAsync(User);

            if (user == null)
                return Unauthorized();

            return Ok(new
            {
                email = user.Email,
                username = user.UserName
            });
        }

        // WYLOGOWANIE
        [HttpPost("logout")]
        [Authorize]
        public async Task<IActionResult> Logout()
        {
            await _signInManager.SignOutAsync();

            return Ok(new { message = "Wylogowano pomyślnie!" });
        }
    }

    // DANE REJESTRACJI
    public class RegisterRequest
    {
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }

    // DANE LOGOWANIA
    public class LoginRequest
    {
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }
}
