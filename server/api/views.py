from django.shortcuts import render
from django.http import HttpResponse, JsonResponse
from django.db.models import QuerySet
from django.core.paginator import Paginator

# Create your views here.

def index(request):
    return HttpResponse("Hello, world! This is the API root.")

from .models import ActivityEvent, Person


# -----------------------------------------------------------------------------
# API Endpoints
# -----------------------------------------------------------------------------

def random_activity_events(request):
    """Return all ActivityEvent records for the given customer with pagination.

    Query parameters:
    - customer_org_id (optional, defaults to first available)
    - account_id (optional, defaults to first available)
    - page (optional, default: 1)
    - page_size (optional, default: 20)
    """
    customer_org_id = request.GET.get("customer_org_id")
    account_id = request.GET.get("account_id")
    page = int(request.GET.get("page", 1))
    page_size = int(request.GET.get("page_size", 20))

    # If no parameters provided, get the first available customer/account
    if not customer_org_id or not account_id:
        first_event = ActivityEvent.objects.first()
        if first_event:
            customer_org_id = first_event.customer_org_id
            account_id = first_event.account_id
        else:
            return JsonResponse({"error": "No activity events found in database."}, status=404)

    events_qs: QuerySet = (
        ActivityEvent.objects.filter(
            customer_org_id=customer_org_id, account_id=account_id
        )
        .order_by("-timestamp")  # Order by newest first
    )

    paginator = Paginator(events_qs, page_size)
    page_obj = paginator.get_page(page)

    # Get related people data
    events_data = []
    for event in page_obj:
        event_data = {
            'id': event.id,
            'timestamp': event.timestamp.isoformat(),
            'activity': event.activity,
            'channel': event.channel,
            'status': event.status,
            'direction': event.direction,
            'people': [],
            'teams': event.involved_team_ids,
            'campaign_name': event.campaign_name,
        }
        
        # Get people details
        for person_data in event.people:
            person_id = person_data.get('id')
            if person_id:
                try:
                    person = Person.objects.get(id=person_id)
                    event_data['people'].append({
                        'id': person.id,
                        'name': f"{person.first_name} {person.last_name}",
                        'email': person.email_address,
                        'role': person_data.get('role_in_touchpoint')
                    })
                except Person.DoesNotExist:
                    # Person not found, skip
                    pass
        
        events_data.append(event_data)

    response = JsonResponse({
        'events': events_data,
        'pagination': {
            'page': page,
            'page_size': page_size,
            'total_pages': paginator.num_pages,
            'total_count': paginator.count,
            'has_next': page_obj.has_next(),
            'has_previous': page_obj.has_previous(),
        }
    }, safe=False)
    response["Access-Control-Allow-Origin"] = "*"
    response["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response["Access-Control-Allow-Headers"] = "Content-Type"
    return response

def timeline_data(request):
    """Return timeline data for the minimap chart."""
    try:
        # Get first available customer/account
        first_event = ActivityEvent.objects.first()
        if not first_event:
            return JsonResponse({"error": "No activity events found in database."}, status=404)

        customer_org_id = first_event.customer_org_id
        account_id = first_event.account_id

        # Simple daily counts - just get all events and group by date
        events = ActivityEvent.objects.filter(
            customer_org_id=customer_org_id,
            account_id=account_id,
            direction="IN"
        ).order_by('timestamp')

        # Group by date manually
        daily_counts = {}
        for event in events:
            date_str = event.timestamp.date().isoformat()
            daily_counts[date_str] = daily_counts.get(date_str, 0) + 1

        chart_data = [{'date': date, 'count': count} for date, count in daily_counts.items()]

        # Simple first touchpoints - just get first event per person
        first_touchpoints = []
        person_first_touch = {}
        
        all_events = ActivityEvent.objects.filter(
            customer_org_id=customer_org_id,
            account_id=account_id
        ).order_by('timestamp')
        
        for event in all_events:
            for person_data in event.people:
                person_id = person_data.get('id')
                if person_id and person_id not in person_first_touch:
                    person_first_touch[person_id] = event.timestamp
                    first_touchpoints.append({
                        'date': event.timestamp.isoformat(),
                        'person_id': person_id,
                        'person_name': f"Person {person_id[:8]}",  # Simplified name
                        'person_email': f"person{person_id[:8]}@example.com"  # Simplified email
                    })

        response = JsonResponse({
            'daily_counts': chart_data,
            'first_touchpoints': first_touchpoints
        })
        response["Access-Control-Allow-Origin"] = "*"
        response["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        response["Access-Control-Allow-Headers"] = "Content-Type"
        return response
        
    except Exception as e:
        response = JsonResponse({"error": str(e)}, status=500)
        response["Access-Control-Allow-Origin"] = "*"
        response["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        response["Access-Control-Allow-Headers"] = "Content-Type"
        return response

def random_persons(request):
    """Return up to 5 random Person records for the given customer.

    Query parameters:
    - customer_org_id (required)
    """

    customer_org_id = request.GET.get("customer_org_id")

    if not customer_org_id:
        return JsonResponse(
            {"error": "'customer_org_id' query parameter is required."},
            status=400,
        )

    persons_qs: QuerySet = (
        Person.objects.filter(customer_org_id=customer_org_id).order_by("?")[:5]
    )

    persons = list(persons_qs.values())
    return JsonResponse(persons, safe=False)
