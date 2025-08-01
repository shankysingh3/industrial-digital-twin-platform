#!/usr/bin/env python3
"""
Real-time sensor data generator for Digital Twin Platform
Generates realistic oil & gas sensor data and sends to WebSocket service
"""

import requests
import json
import time
import random
import math
from datetime import datetime, timezone

# WebSocket service endpoint
WEBSOCKET_SERVICE_URL = "http://localhost:8015"

# Asset definitions for oil & gas operations
ASSETS = [
    {"id": "UNIT_001", "name": "Crude Distillation Unit", "type": "distillation"},
    {"id": "UNIT_002", "name": "Fluid Catalytic Cracker", "type": "cracking"},
    {"id": "UNIT_003", "name": "Hydrotreater Unit", "type": "hydrotreating"},
    {"id": "UNIT_004", "name": "Reformer Unit", "type": "reforming"}
]

# Sensor definitions with realistic ranges
SENSORS = {
    "temperature": {"unit": "°C", "base": 85, "variation": 15, "noise": 2},
    "pressure": {"unit": "bar", "base": 45, "variation": 10, "noise": 1},
    "flow_rate": {"unit": "L/min", "base": 120, "variation": 30, "noise": 5},
    "vibration": {"unit": "mm/s", "base": 2.5, "variation": 1, "noise": 0.3},
    "efficiency": {"unit": "%", "base": 88, "variation": 8, "noise": 1}
}

def generate_sensor_value(sensor_type, time_factor, asset_type):
    """Generate realistic sensor value with time-based variation"""
    config = SENSORS[sensor_type]
    base = config["base"]
    variation = config["variation"]
    noise = config["noise"]
    
    # Asset-specific adjustments
    if asset_type == "cracking" and sensor_type == "temperature":
        base += 20  # Cracking units run hotter
    elif asset_type == "hydrotreating" and sensor_type == "pressure":
        base += 15  # Hydrotreating units run at higher pressure
    
    # Time-based sinusoidal variation (simulates daily cycles)
    sine_variation = math.sin(time_factor * 2 * math.pi) * variation * 0.3
    
    # Slower trending (simulates process changes)
    trend_variation = math.sin(time_factor * 0.1) * variation * 0.2
    
    # Random noise
    random_noise = random.uniform(-noise, noise)
    
    # Calculate final value
    value = base + sine_variation + trend_variation + random_noise
    
    # Ensure positive values
    return max(0, round(value, 2))

def send_sensor_data(asset_id, sensor_type, value, unit, timestamp, quality="good"):
    """Send sensor data to WebSocket service"""
    data = {
        "asset_id": asset_id,
        "sensor_type": sensor_type,
        "value": value,
        "unit": unit,
        "timestamp": timestamp,
        "quality": quality
    }
    
    try:
        response = requests.post(
            f"{WEBSOCKET_SERVICE_URL}/publish/sensor-data",
            json=data,
            timeout=5
        )
        if response.status_code == 200:
            print(f"✓ {asset_id} {sensor_type}: {value}{unit}")
            return True
        else:
            print(f"✗ Failed to send {asset_id} {sensor_type}: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"✗ Connection error: {e}")
        return False

def generate_alert(asset_id, sensor_type, value, threshold, severity="warning"):
    """Generate alert for threshold violation"""
    alert_data = {
        "alert_id": f"ALT_{int(time.time())}",
        "asset_id": asset_id,
        "alert_type": "threshold_violation",
        "sensor_type": sensor_type,
        "current_value": value,
        "threshold": threshold,
        "severity": severity,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "message": f"{sensor_type.title()} {severity}: {value} exceeds threshold {threshold}"
    }
    
    try:
        response = requests.post(
            f"{WEBSOCKET_SERVICE_URL}/publish/alert",
            json=alert_data,
            timeout=5
        )
        if response.status_code == 200:
            print(f"🚨 ALERT: {asset_id} {sensor_type} {severity} - {value}")
            return True
    except requests.exceptions.RequestException as e:
        print(f"✗ Alert send error: {e}")
    return False

def main():
    """Main data generation loop"""
    print("🏭 Digital Twin Platform - Sensor Data Generator")
    print("=" * 50)
    print("Generating realistic oil & gas sensor data...")
    print(f"WebSocket Service: {WEBSOCKET_SERVICE_URL}")
    print(f"Assets: {len(ASSETS)}")
    print(f"Sensors per asset: {len(SENSORS)}")
    print()
    
    cycle_count = 0
    
    try:
        while True:
            timestamp = datetime.now(timezone.utc).isoformat()
            time_factor = time.time() / 3600  # Hours since epoch
            
            print(f"Cycle {cycle_count + 1} - {datetime.now().strftime('%H:%M:%S')}")
            
            # Generate data for each asset
            for asset in ASSETS:
                asset_id = asset["id"]
                asset_type = asset["type"]
                
                # Generate sensor readings
                for sensor_type in SENSORS:
                    value = generate_sensor_value(sensor_type, time_factor, asset_type)
                    unit = SENSORS[sensor_type]["unit"]
                    
                    # Send sensor data
                    success = send_sensor_data(asset_id, sensor_type, value, unit, timestamp)
                    
                    if success:
                        # Check for alert conditions
                        if sensor_type == "temperature" and value > 100:
                            generate_alert(asset_id, sensor_type, value, 100, "warning")
                        elif sensor_type == "pressure" and value > 60:
                            generate_alert(asset_id, sensor_type, value, 60, "critical")
                        elif sensor_type == "vibration" and value > 4:
                            generate_alert(asset_id, sensor_type, value, 4, "warning")
                    
                    # Small delay between sensors
                    time.sleep(0.1)
            
            cycle_count += 1
            print(f"Completed cycle {cycle_count}")
            print("-" * 30)
            
            # Wait before next cycle
            time.sleep(5)  # 5 seconds between cycles
            
    except KeyboardInterrupt:
        print("\n🛑 Data generation stopped by user")
    except Exception as e:
        print(f"\n❌ Error: {e}")
    
    print(f"Generated {cycle_count} data cycles")
    print("Goodbye! 👋")

if __name__ == "__main__":
    main()