<div align="center">

# Intelligent Real-Time Weather Tracking System

**A distributed, IoT-based platform for localized environmental monitoring, real-time data transmission, and web-based visualization.**

[![Frontend](https://img.shields.io/badge/Frontend-Live-16a34a?style=for-the-badge)](https://intelligent-real-time-weather-tracking-system-ewfvlx6j0.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend-API-2563eb?style=for-the-badge)](https://intelligent-real-time-weather-tracking.onrender.com)

**Project motto:** *One pipeline — from raw environmental data to actionable information.*

</div>

---

## Overview

Weather conditions can vary significantly across nearby locations. A single monitoring point or delayed measurements may not provide enough detail for understanding local environmental conditions.

This project develops a cost-conscious, distributed weather-monitoring system using ESP32-based sensor nodes and LoRa communication. Each node collects environmental measurements and transmits them wirelessly to a ground station. A Python application at the ground station parses the received data and forwards it to a Node.js/Express backend. The backend validates and stores readings in MongoDB Atlas and uses Socket.IO to deliver updates to the React dashboard.

The platform is designed around modular sensor nodes, long-range communication, centralized data handling, and real-time visualization.

## Live Deployment

| Component | Link |
|---|---|
| Web dashboard | [Open the live application](https://intelligent-real-time-weather-tracking-system-ewfvlx6j0.vercel.app/) |
| Backend API | [Open the backend service](https://intelligent-real-time-weather-tracking.onrender.com) |

> The frontend is hosted on Vercel, the backend is hosted on Render, and the database is MongoDB Atlas. The live dashboard depends on the backend and database being available.

## System Architecture

The system is organized into four main stages: sensor acquisition, wireless communication, ground-station forwarding, and cloud-backed visualization.

```mermaid
flowchart TD
    subgraph N["Distributed Sensor Node(s)"]
        S["BME680 · DPS310 · TLV493D"]
        E["ESP32-WROOM-32"]
        L1["RYLR896 LoRa Transmitter"]
        S -->|"I²C"| E
        E -->|"UART"| L1
    end

    L1 -->|"LoRa wireless link"| L2["RYLR896 Receiver"]

    subgraph G["Ground Station"]
        L2 -->|"UART"| R["ESP32 Receiver"]
        R -->|"USB Serial · JSON"| P["Python Ground-Station Application"]
    end

    subgraph C["Backend and Cloud"]
        P -->|"HTTP POST · JSON"| API["Node.js + Express API"]
        API --> DB[("MongoDB Atlas")]
        API -->|"Socket.IO events"| UI["React Web Dashboard"]
    end

    DB -->|"Historical readings"| UI
```

### Data flow

1. **Sensing:** The sensor modules collect temperature, humidity, pressure, gas-resistance, and magnetic-field measurements.
2. **Node processing:** The ESP32-WROOM-32 reads the sensors over I²C and prepares the sensor payload.
3. **Wireless transmission:** The node sends the payload through the RYLR896 LoRa module using UART-based communication.
4. **Reception:** A ground-station LoRa receiver receives the wireless packet and passes it to the receiver ESP32.
5. **Ground-station processing:** The Python application reads serial data, parses the JSON payload, and forwards the required data.
6. **Backend processing:** The Express API receives the HTTP request, validates/processes the reading, and stores it in MongoDB Atlas.
7. **Live visualization:** Socket.IO sends new readings to the React dashboard, where users can monitor sensor values and historical trends.

## Hardware

### Sensor-node hardware

The sensor node is built around an ESP32-WROOM-32, three environmental/magnetic sensor modules, and a LoRa transceiver.

![Sensor node hardware](docs/images/sensor-node-hardware.jpg)

*Actual sensor-node hardware assembled for the project.*

For a component-labelled view:

![Annotated sensor node hardware](docs/images/sensor-node-hardware-annotated.png)

### Hardware components

| Component | Role |
|---|---|
| ESP32-WROOM-32 | Main microcontroller; handles sensor acquisition and node-side communication |
| BME680 | Measures temperature, relative humidity, pressure, and gas resistance |
| DPS310 | Dedicated high-precision barometric pressure and temperature sensing; supports altitude-related analysis |
| TLV493D | 3-axis magnetic-field measurement |
| RYLR896 LoRa module | Long-range, low-power wireless data transmission and reception |
| Ground-station ESP32 + RYLR896 | Receives LoRa packets and forwards them to the host computer over USB serial |

### Interfaces used

- **I²C:** Sensor communication with the ESP32.
- **UART:** ESP32-to-LoRa module communication and receiver-side serial communication.
- **LoRa:** Wireless communication between sensor nodes and the ground station.
- **USB Serial:** Ground-station connection to the host computer.

## Technology Stack

| Layer | Technologies |
|---|---|
| Sensor-node firmware | ESP32-WROOM-32, Arduino-compatible development environment, C/C++ |
| Sensors | BME680, DPS310, TLV493D |
| Wireless communication | RYLR896 LoRa modules, UART |
| Ground station | Python, serial communication, JSON parsing |
| Backend | Node.js, Express.js |
| Real-time communication | Socket.IO |
| Database | MongoDB Atlas |
| Frontend | React.js, JavaScript, HTML, CSS |
| Frontend hosting | Vercel |
| Backend hosting | Render |

## Dashboard Capabilities

The web application provides a centralized interface for observing environmental data from the connected sensor network.

- Live environmental readings from the active sensor node.
- Temperature, humidity, and atmospheric-pressure monitoring.
- Gas-resistance and magnetometer readings where available.
- Historical trend visualization.
- Node-oriented monitoring.
- Analytics, alerts, reports, and forecast sections exposed in the dashboard interface.

*Displayed values depend on the measurements received from the connected hardware and the availability of stored data.*

## Communication Experiment

The project presentation reports LoRa packet-reception tests at distances of **3 m, 10 m, 50 m, 100 m, 200 m, 300 m, and 350 m**. The reported packet delivery ratio was 100% at each tested distance for the finite packet samples used.

The presentation also reports RSSI, SNR, and packet interarrival measurements. These results describe the tested setup and conditions; they should not be interpreted as a guaranteed operating range or universal reliability figure. Further repeated testing under different obstruction and environmental conditions is required.

## Repository Scope

The deployed `main` application covers the sensor-to-dashboard pipeline described above. Experimental machine-learning development is maintained separately and is not required to run the deployed frontend/backend application.

## Getting Started

To run the project locally, you will need:

- Node.js and npm for the backend and frontend.
- Python for the ground-station application.
- A MongoDB Atlas connection string, or another configured MongoDB deployment.
- The required environment variables for the backend and frontend.
- ESP32 sensor-node and LoRa receiver hardware for live hardware ingestion.

Use the setup instructions and scripts in the respective `frontend`, `backend`, and ground-station directories. Do not commit `.env` files, database credentials, API secrets, or other private configuration.

## Project Objectives

- Build a cost-conscious and modular environmental monitoring solution.
- Collect multiple environmental parameters from distributed sensor nodes.
- Use LoRa for long-range, low-power wireless communication.
- Forward sensor observations through a ground station to a cloud backend.
- Store readings for historical analysis.
- Provide a real-time web interface for monitoring and visualization.

## Limitations and Future Work

The current project provides the core sensor acquisition, LoRa communication, backend storage, and dashboard pipeline. The following are potential extensions rather than claims about currently completed functionality:

- Expand deployment and multi-node scheduling.
- Perform longer-duration packet-delivery tests under varied obstruction conditions.
- Add PM2.5 and PM10 environmental sensors.
- Explore LoRa mesh networking for multi-hop communication.
- Improve energy management and evaluate solar/MPPT support.
- Validate predictive models against accumulated live sensor observations before integrating them into operational forecasts.

## Contributors

- Om Kamatkar
- Shaman Jain
- Vansh Butolia
- Sujal Agrawal

**Project Guide:** Dr. Richa Khandelwal  
**Department:** Electronics Engineering  
**Institution:** Shri Ramdeobaba College of Engineering and Management, Nagpur

---

<div align="center">

**Intelligent Real-Time Weather Tracking System**  
*From distributed sensing to real-time environmental awareness.*

</div>
