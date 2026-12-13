using UOGTransport.API.Enums;

namespace UOGTransport.API.DTOs;

public class ComplaintRequest
{
    public ComplaintType Type { get; set; }
    public string Description { get; set; } = string.Empty;
    public Guid? TripId { get; set; }
}

public class ComplaintResponse
{
    public Guid Id { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string RollNumber { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public Guid? TripId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
}

public class EmergencyRequest
{
    public EmergencyType Type { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public Guid? TripId { get; set; }
}

public class EmergencyResponse
{
    public Guid Id { get; set; }
    public string ReportedByName { get; set; } = string.Empty;
    public string ReportedByRole { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public string Status { get; set; } = string.Empty;
    public Guid? TripId { get; set; }
    public string? BusNumber { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class StatusUpdateRequest
{
    public CaseStatus Status { get; set; }
}