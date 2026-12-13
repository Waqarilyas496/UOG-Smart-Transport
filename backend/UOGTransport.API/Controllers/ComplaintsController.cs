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
public class ComplaintsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ComplaintsController(AppDbContext db)
    {
        _db = db;
    }

    private Guid? CurrentUserId()
    {
        var claim = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        return Guid.TryParse(claim, out var id) ? id : null;
    }

    private static ComplaintResponse ToResponse(Complaint c) => new()
    {
        Id = c.Id,
        StudentName = c.Student?.User?.FullName ?? string.Empty,
        RollNumber = c.Student?.RollNumber ?? string.Empty,
        Type = c.Type.ToString(),
        Description = c.Description,
        Status = c.Status.ToString(),
        TripId = c.TripId,
        CreatedAt = c.CreatedAt,
        ResolvedAt = c.ResolvedAt
    };

    // POST /api/complaints - a student files a complaint
    [HttpPost]
    [Authorize(Roles = "Student")]
    public async Task<ActionResult<ComplaintResponse>> Create(ComplaintRequest request)
    {
        var userId = CurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var student = await _db.Students.Include(s => s.User).FirstOrDefaultAsync(s => s.UserId == userId);
        if (student == null)
        {
            return BadRequest(new { message = "Student profile not found for this account." });
        }

        var description = request.Description?.Trim() ?? string.Empty;
        if (description.Length == 0)
        {
            return BadRequest(new { message = "Please describe the problem." });
        }

        if (description.Length > 1000)
        {
            return BadRequest(new { message = "Description is too long (maximum 1000 characters)." });
        }

        if (!Enum.IsDefined(request.Type))
        {
            return BadRequest(new { message = "Invalid complaint type." });
        }

        if (request.TripId != null && !await _db.Trips.AnyAsync(t => t.Id == request.TripId))
        {
            return BadRequest(new { message = "Trip not found." });
        }

        var complaint = new Complaint
        {
            Id = Guid.NewGuid(),
            StudentId = student.Id,
            TripId = request.TripId,
            Type = request.Type,
            Description = description,
            Status = CaseStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        _db.Complaints.Add(complaint);
        await _db.SaveChangesAsync();

        complaint.Student = student;
        return Ok(ToResponse(complaint));
    }

    // GET /api/complaints/me - a student sees only their own complaints
    [HttpGet("me")]
    [Authorize(Roles = "Student")]
    public async Task<ActionResult<List<ComplaintResponse>>> GetMine()
    {
        var userId = CurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var student = await _db.Students.FirstOrDefaultAsync(s => s.UserId == userId);
        if (student == null)
        {
            return NotFound(new { message = "Student profile not found for this account." });
        }

        var items = await _db.Complaints
            .Include(c => c.Student).ThenInclude(s => s!.User)
            .Where(c => c.StudentId == student.Id)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return Ok(items.Select(ToResponse).ToList());
    }

    // GET /api/complaints - admins see everything
    [HttpGet]
    [Authorize(Roles = "TransportAdmin,SuperAdmin")]
    public async Task<ActionResult<List<ComplaintResponse>>> GetAll()
    {
        var items = await _db.Complaints
            .Include(c => c.Student).ThenInclude(s => s!.User)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return Ok(items.Select(ToResponse).ToList());
    }

    // PUT /api/complaints/{id}/status - admins move a complaint through its workflow
    [HttpPut("{id}/status")]
    [Authorize(Roles = "TransportAdmin,SuperAdmin")]
    public async Task<IActionResult> UpdateStatus(Guid id, StatusUpdateRequest request)
    {
        var complaint = await _db.Complaints.FirstOrDefaultAsync(c => c.Id == id);
        if (complaint == null)
        {
            return NotFound(new { message = "Complaint not found." });
        }

        if (!Enum.IsDefined(request.Status))
        {
            return BadRequest(new { message = "Invalid status." });
        }

        complaint.Status = request.Status;
        complaint.AssignedToUserId = request.Status == CaseStatus.Pending ? null : CurrentUserId();

        if (request.Status is CaseStatus.Resolved or CaseStatus.Closed)
        {
            complaint.ResolvedAt ??= DateTime.UtcNow;
        }
        else
        {
            complaint.ResolvedAt = null;
        }

        await _db.SaveChangesAsync();
        return NoContent();
    }
}