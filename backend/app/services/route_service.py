import json
import math
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

from app.schemas.route import (
    CityCoordinate,
    RouteCompareResponse,
    RouteOptionOut,
    RouteWaypoint,
)
from app.schemas.tracking import ETACalculationResponse


# Realistic coordinates for major Indian logistics hubs
INDIAN_CITIES: Dict[str, Dict] = {
    "bengaluru": {"name": "Bengaluru", "state": "Karnataka", "lat": 12.9716, "lng": 77.5946},
    "bangalore": {"name": "Bengaluru", "state": "Karnataka", "lat": 12.9716, "lng": 77.5946},
    "mysuru": {"name": "Mysuru", "state": "Karnataka", "lat": 12.2958, "lng": 76.6394},
    "mysore": {"name": "Mysuru", "state": "Karnataka", "lat": 12.2958, "lng": 76.6394},
    "chennai": {"name": "Chennai", "state": "Tamil Nadu", "lat": 13.0827, "lng": 80.2707},
    "hyderabad": {"name": "Hyderabad", "state": "Telangana", "lat": 17.3850, "lng": 78.4867},
    "pune": {"name": "Pune", "state": "Maharashtra", "lat": 18.5204, "lng": 73.8567},
    "mumbai": {"name": "Mumbai", "state": "Maharashtra", "lat": 19.0760, "lng": 72.8777},
    "coimbatore": {"name": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0168, "lng": 76.9558},
    "mangaluru": {"name": "Mangaluru", "state": "Karnataka", "lat": 12.9141, "lng": 74.8560},
    "mangalore": {"name": "Mangaluru", "state": "Karnataka", "lat": 12.9141, "lng": 74.8560},
    "delhi": {"name": "Delhi NCR", "state": "Delhi", "lat": 28.6139, "lng": 77.2090},
    "ahmedabad": {"name": "Ahmedabad", "state": "Gujarat", "lat": 23.0225, "lng": 72.5714},
    "kochi": {"name": "Kochi", "state": "Kerala", "lat": 9.9312, "lng": 76.2673},
    "visakhapatnam": {"name": "Visakhapatnam", "state": "Andhra Pradesh", "lat": 17.6868, "lng": 83.2185},
}

TRAFFIC_SPEED_FACTORS = {
    "Low": 1.0,
    "Moderate": 0.82,
    "High": 0.62,
}

# Fuel consumption (L per 100 km) & cost per liter (INR)
VEHICLE_FUEL_CONSUMPTION = {
    "Truck": 26.0,
    "Container Vehicle": 32.0,
    "Bus": 22.0,
    "Van": 12.0,
    "Car": 8.0,
}
FUEL_PRICE_INR = {
    "Diesel": 90.0,
    "Petrol": 102.0,
    "CNG": 78.0,
    "Hybrid": 88.0,
    "Electric": 22.0,  # Equivalent INR per kWh-100km unit
}


class RouteService:
    @staticmethod
    def list_cities() -> List[CityCoordinate]:
        seen = set()
        cities = []
        for entry in INDIAN_CITIES.values():
            if entry["name"] not in seen:
                seen.add(entry["name"])
                cities.append(CityCoordinate(**entry))
        return sorted(cities, key=lambda c: c.name)

    @staticmethod
    def resolve_coordinates(location_name: str, fallback_offset: float = 0.0) -> Tuple[float, float]:
        if not location_name:
            return (12.9716 + fallback_offset, 77.5946 + fallback_offset)
        lowered = location_name.lower()
        for key, data in INDIAN_CITIES.items():
            if key in lowered:
                return (data["lat"], data["lng"])
        return (12.9716 + fallback_offset, 77.5946 + fallback_offset)

    @staticmethod
    def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
        r = 6371.0
        phi1 = math.radians(lat1)
        phi2 = math.radians(lat2)
        d_phi = math.radians(lat2 - lat1)
        d_lambda = math.radians(lng2 - lng1)
        a = (
            math.sin(d_phi / 2) ** 2
            + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
        )
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return max(r * c, 5.0)

    @staticmethod
    def generate_waypoints(
        lat1: float,
        lng1: float,
        lat2: float,
        lng2: float,
        curve_offset: float = 0.0,
        steps: int = 12,
    ) -> List[RouteWaypoint]:
        points: List[RouteWaypoint] = []
        for i in range(steps + 1):
            t = i / steps
            # Parabolic curve offset so different route types are visually distinct on Leaflet
            arc = math.sin(t * math.pi) * curve_offset
            lat = lat1 + (lat2 - lat1) * t + arc
            lng = lng1 + (lng2 - lng1) * t - arc * 0.65
            points.append(RouteWaypoint(lat=round(lat, 5), lng=round(lng, 5)))
        return points

    @staticmethod
    def _default_traffic_for_corridor(origin: str, destination: str, route_type: str) -> str:
        corridor = f"{origin} {destination}".lower()
        if route_type == "Traffic Avoidance":
            return "Low"
        if any(hub in corridor for hub in ["mumbai", "bengaluru", "bangalore", "chennai", "delhi"]):
            return "High" if route_type == "Shortest Route" else "Moderate"
        return "Low" if route_type == "Fastest Route" else "Moderate"

    @classmethod
    def compare_routes(
        cls,
        origin: str,
        destination: str,
        preference: str = "Fastest Route",
        vehicle_type: Optional[str] = None,
        fuel_type: Optional[str] = None,
        simulated_traffic: Optional[str] = None,
    ) -> RouteCompareResponse:
        lat1, lng1 = cls.resolve_coordinates(origin)
        lat2, lng2 = cls.resolve_coordinates(destination, fallback_offset=0.6)
        straight_km = cls.haversine_km(lat1, lng1, lat2, lng2)

        v_type = vehicle_type or "Truck"
        f_type = fuel_type or "Diesel"
        base_l_per_100km = VEHICLE_FUEL_CONSUMPTION.get(v_type, 22.0)
        fuel_price = FUEL_PRICE_INR.get(f_type, 90.0)

        # Deterministic route profiles
        profiles = [
            {
                "route_type": "Fastest Route",
                "dist_mult": 1.18,
                "base_speed": 68.0,
                "fuel_mult": 1.04,
                "curve": 0.14,
                "desc": "Uses primary National Highways & expressways for highest average speed.",
            },
            {
                "route_type": "Shortest Route",
                "dist_mult": 1.10,
                "base_speed": 52.0,
                "fuel_mult": 1.00,
                "curve": 0.02,
                "desc": "Direct state highway corridor minimizing total kilometers.",
            },
            {
                "route_type": "Fuel Efficient Route",
                "dist_mult": 1.15,
                "base_speed": 55.0,
                "fuel_mult": 0.86,
                "curve": -0.10,
                "desc": "Steady-speed gradient corridor reducing fuel burn by ~14%.",
            },
            {
                "route_type": "Traffic Avoidance",
                "dist_mult": 1.24,
                "base_speed": 62.0,
                "fuel_mult": 0.96,
                "curve": -0.22,
                "desc": "Ring-road & outer bypass corridor avoiding urban congestion.",
            },
        ]

        now = datetime.now(timezone.utc)
        route_options: List[RouteOptionOut] = []

        for p in profiles:
            r_type = p["route_type"]
            traffic = simulated_traffic if simulated_traffic in TRAFFIC_SPEED_FACTORS else cls._default_traffic_for_corridor(origin, destination, r_type)
            if r_type == "Traffic Avoidance" and traffic == "High":
                traffic = "Moderate"

            distance_km = round(straight_km * p["dist_mult"], 1)
            traffic_factor = TRAFFIC_SPEED_FACTORS.get(traffic, 0.82)
            effective_speed = round(p["base_speed"] * traffic_factor, 1)

            ideal_duration_min = (distance_km / p["base_speed"]) * 60.0
            actual_duration_min = round((distance_km / effective_speed) * 60.0, 1)
            traffic_delay_min = round(max(actual_duration_min - ideal_duration_min, 0.0), 1)

            fuel_liters = round((distance_km / 100.0) * base_l_per_100km * p["fuel_mult"], 2)
            fuel_cost = round(fuel_liters * fuel_price, 2)

            # Explainable optimization score (0-100) weighted by user preference
            if preference == "Shortest Route":
                score = max(40.0, 100.0 - (distance_km / max(straight_km, 1.0) - 1.0) * 120.0)
            elif preference == "Fuel Efficient Route":
                score = max(40.0, 100.0 - (p["fuel_mult"] - 0.80) * 150.0)
            elif preference == "Traffic Avoidance":
                score = 95.0 if traffic == "Low" else (78.0 if traffic == "Moderate" else 58.0)
            else:  # Fastest Route
                score = max(40.0, 100.0 - (actual_duration_min / max(ideal_duration_min, 1.0) - 1.0) * 60.0 - (p["dist_mult"] - 1.1) * 40.0)

            if r_type == preference:
                score = min(99.0, score + 8.0)

            eta_dt = now + timedelta(minutes=actual_duration_min)
            waypoints = cls.generate_waypoints(lat1, lng1, lat2, lng2, curve_offset=p["curve"])

            route_options.append(
                RouteOptionOut(
                    route_type=r_type,
                    origin=origin,
                    destination=destination,
                    origin_coords=RouteWaypoint(lat=lat1, lng=lng1),
                    destination_coords=RouteWaypoint(lat=lat2, lng=lng2),
                    distance_km=distance_km,
                    estimated_duration_min=actual_duration_min,
                    estimated_fuel_liters=fuel_liters,
                    estimated_fuel_cost_inr=fuel_cost,
                    average_speed_kmh=effective_speed,
                    traffic_condition=traffic,
                    is_simulated_traffic=True,
                    traffic_delay_min=traffic_delay_min,
                    optimization_score=round(score, 1),
                    eta_iso=eta_dt.isoformat(),
                    explanation=f"{p['desc']} Simulated {traffic} traffic ({int(traffic_factor * 100)}% flow speed).",
                    waypoints=waypoints,
                    recommended=(r_type == preference),
                )
            )

        route_options.sort(key=lambda r: (not r.recommended, -r.optimization_score))

        return RouteCompareResponse(
            origin=origin,
            destination=destination,
            selected_preference=preference,
            vehicle_type=v_type,
            fuel_type=f_type,
            routes=route_options,
        )

    @staticmethod
    def calculate_eta(
        total_distance_km: float,
        progress_pct: float = 0.0,
        average_speed_kmh: float = 55.0,
        traffic_level: str = "Moderate",
        departure_time: Optional[datetime] = None,
    ) -> ETACalculationResponse:
        now = datetime.now(timezone.utc)
        dep = departure_time or now
        factor = TRAFFIC_SPEED_FACTORS.get(traffic_level, 0.82)
        effective_speed = round(max(average_speed_kmh * factor, 10.0), 1)

        distance_remaining = round(total_distance_km * max(0.0, (100.0 - progress_pct) / 100.0), 2)
        initial_eta_minutes = round((total_distance_km / average_speed_kmh) * 60.0, 1)
        remaining_minutes = round((distance_remaining / effective_speed) * 60.0, 1)

        initial_eta_dt = dep + timedelta(minutes=initial_eta_minutes)
        updated_eta_dt = now + timedelta(minutes=remaining_minutes)

        explanation = (
            f"Remaining Distance ({distance_remaining} km) ÷ Effective Speed ({effective_speed} km/h "
            f"= Base {average_speed_kmh} km/h × {factor} {traffic_level} traffic factor) × 60 = {remaining_minutes} min"
        )

        return ETACalculationResponse(
            total_distance_km=total_distance_km,
            distance_remaining_km=distance_remaining,
            progress_pct=progress_pct,
            base_speed_kmh=average_speed_kmh,
            traffic_level=traffic_level,
            traffic_speed_multiplier=factor,
            effective_speed_kmh=effective_speed,
            initial_eta_minutes=initial_eta_minutes,
            remaining_minutes=remaining_minutes,
            initial_eta_iso=initial_eta_dt.isoformat(),
            updated_eta_iso=updated_eta_dt.isoformat(),
            is_simulated_traffic=True,
            formula_explanation=explanation,
        )
