CATEGORIES = [
    "Electrical", "Plumbing", "Internet & Wi-Fi", "Cleanliness", "Furniture",
    "Classroom Equipment", "Safety & Security", "Civil & Structural", "Other",
]

LOCATIONS = [
    "Academic Block A", "Academic Block B", "Central Library", "Computer Science Lab",
    "Main Auditorium", "Cafeteria", "Boys Hostel", "Girls Hostel", "Sports Complex",
    "Parking Area", "Administrative Block", "Campus Grounds",
]

PRIORITIES = ["Low", "Medium", "High", "Critical"]
STATUSES = ["Pending", "In Progress", "Resolved", "Rejected"]
CLOSED_STATUSES = ("Resolved", "Rejected")

# A location with at least this many reports is flagged as frequently reported.
HOTSPOT_THRESHOLD = 3
