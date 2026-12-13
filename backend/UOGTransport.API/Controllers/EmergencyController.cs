using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.IdentityModel.Tokens.Jwt;
using UOGTransport.API.Data;
using UOGTransport.API.DTOs;
using UOGTransport.API.Enums;
using UOGTransport.API.Models;

namespace UOGTransport.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EmergencyController : ControllerBase
{
    private readonly AppDbContext _db;

    public EmergencyController(AppDbContext db)
    {
        _db = db;
    }

    private Guid? CurrentUserId()
    {
        var claim = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        return Guid.TryParse(claim, out var id) ? id : null;
    }

    private static EmergencyResponse ToResponse(EmergencyReport e) => new()
    {
        Id = e.Id,
        ReportedByName = e.ReportedByUser?.FullName ?? string.Empty,
        ReportedByRole = e.ReportedByUser?.Role.ToString() ?? string.Empty,
        Type = e.Type.ToString(),
        Description = e.Description,
        Latitude = e.Latitude,
        Longitude = e.Longitude,
        Status = e.Status.ToString(),
        TripId = e.TripId,
        BusNumber = e.Trip?.Bus?.BusNumber,
        CreatedAt = e.CreatedAt
    };

    // POST /api/emergency - a driver or student reports an emergency
    [HttpPost]
    [Authorize(Roles = "Driver,Student")]
    public async Task<ActionResult<EmergencyResponse>> Report(EmergencyRequest request)
    {
        var userId = CurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null)
        {
            return Unauthorized();
        }

        if (!Enum.IsDefined(request.Type))
        {
            return BadRequest(new { message = "Invalid emergency type." });
        }

        var description = request.Description?.Trim() ?? string.Empty;
        if (description.Length > 500)
        {
            return BadRequest(new { message = "Description is too long (maximum 500 characters)." });
        }

        if ((request.Latitude == null) != (request.Longitude == null))
        {
            return BadRequest(new { message = "Send both latitude and longitude, or neither." });
        }

        if (request.Latitude is < -90 or > 90 || request.Longitude is < -180 or > 180)
        {
            return BadRequest(new { message = "Invalid coordinates." });
        }

        var tripId = request.TripId;

        // A driver's report is attached to their active trip automatically
        if (tripId == null && User.IsInRole("Driver"))
        {
            var driver = await _db.Drivers.FirstOrDefaultAsync(d => d.UserId == userId);
            if (driver != null)
            {
                tripId = await _db.Trips
                    .Where(t => t.DriverId == driver.Id && t.Status == TripStatus.Active)
                    .Select(t => (Guid?)t.Id)
                    .FirstOrDefaultAsync();
            }
        }

        if (tripId != null && !await _db.Trips.AnyAsync(t => t.Id == tripId))
        {
            return BadRequest(new { message = "Trip not found." });
        }

        var report = new EmergencyReport
        {
            Id = Guid.NewGuid(),
            TripId = tripId,
            ReportedByUserId = user.Id,
            Type = request.Type,
            Description = description,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            Status = CaseStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        _db.EmergencyReports.Add(report);
        await _db.SaveChangesAsync();

        report.ReportedByUser = user;
        return Ok(ToResponse(report));
    }

    // GET /api/emergency - admins see all reports, newest first
    [HttpGet]
    [Authorize(Roles = "TransportAdmin,SuperAdmin")]
    public async Task<ActionResult<List<EmergencyResponse>>> GetAll()
    {
        var items = await _db.EmergencyReports
            .Include(e => e.ReportedByUser)
            .Include(e => e.Trip).ThenInclude(t => t!.Bus)
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync();

        return Ok(items.Select(ToResponse).ToList());
    }

    // PUT /api/emergency/{id}/status - admins update progress
    [HttpPut("{id}/status")]
    [Authorize(Roles = "TransportAdmin,SuperAdmin")]
    public async Task<IActionResult> UpdateStatus(Guid id, StatusUpdateRequest request)
    {
        var report = await _db.EmergencyReports.FirstOrDefaultAsync(e => e.Id == id);
        if (report == null)
        {
            return NotFound(new { message = "Report not found." });
        }

        if (!Enum.IsDefined(request.Status))
        {
            return BadRequest(new { message = "Invalid status." });
        }

        report.Status = request.Status;
        await _db.SaveChangesAsync();
        return NoContent();
    }
}