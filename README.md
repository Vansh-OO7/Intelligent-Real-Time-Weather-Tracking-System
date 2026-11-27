<div align="center">

# Intelligent Real-Time Weather Tracking System

**A distributed IoT and machine-learning platform for localized environmental monitoring, real-time telemetry, historical analytics, and short-term weather prediction.**

[![Frontend](https://img.shields.io/badge/Frontend-Live-16a34a?style=for-the-badge)](https://intelligent-real-time-weather-tracking-system-ewfvlx6j0.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend-API-2563eb?style=for-the-badge)](https://intelligent-real-time-weather-tracking.onrender.com)

**Project motto:** *One pipeline — from raw environmental data to actionable information.*

</div>

---

## Overview

Weather conditions can vary significantly across nearby locations. A single monitoring point or delayed measurements may not provide enough detail for understanding local environmental conditions.

This project brings together a distributed ESP32-based weather-monitoring system, LoRa communication, a cloud-connected web dashboard, and a machine-learning research pipeline. Sensor nodes acquire environmental measurements and transmit them to a ground station. A Python application parses the received packets and forwards the data to a Node.js/Express backend. The backend stores readings in MongoDB Atlas and uses Socket.IO to push updates to the React dashboard.

Alongside real-time monitoring, the ML pipeline uses historical Open-Meteo ERA5 weather data to train and evaluate short-term forecasting and rain-event classification models. The longer-term objective is to combine historical weather patterns with accumulated observations from the deployed sensor network.

## Live Deployment

| Component | Link |
|---|---|
| Web dashboard | [Open the live application](https://intelligent-real-time-weather-tracking-system-ewfvlx6j0.vercel.app/) |
| Backend API | [Open the backend service](https://intelligent-real-time-weather-tracking.onrender.com) |

> The frontend is hosted on Vercel, the backend is hosted on Render, and the database is MongoDB Atlas. The ML training pipeline is maintained separately from the currently deployed `main` application; its historical-data evaluation results are described below.

## System Architecture

The system has two connected paths: a **live IoT telemetry path** for acquiring and visualizing sensor observations, and an **ML pipeline** for learning from historical weather data and producing evaluated prediction models.

```mermaid
flowchart TD
    subgraph HW["1. Distributed IoT Sensor Network"]
        S["BME680 · DPS310 · TLV493D"]
        ESP["ESP32-WROOM-32"]
        TX["RYLR896 LoRa Transmitter"]
        S -->|"I²C"| ESP
        ESP -->|"UART"| TX
    end

    TX -->|"LoRa wireless link"| RX["RYLR896 Receiver"]
    subgraph GS["2. Ground Station"]
        RX -->|"UART"| ESPRX["Receiver ESP32"]
        ESPRX -->|"USB Serial · JSON"| PY["Python Ground-Station Application"]
    end

    subgraph CLOUD["3. Backend and Real-Time Application"]
        PY -->|"HTTP POST · JSON"| API["Node.js + Express API"]
        API --> DB[("MongoDB Atlas")]
        API -->|"Socket.IO events"| WEB["React Dashboard"]
        DB -->|"Historical readings"| WEB
    end

    subgraph ML["4. Machine-Learning Research Pipeline"]
        ERA["Open-Meteo ERA5 Historical Data"]
        PRE["Cleaning · Hourly Alignment · Feature Engineering"]
        TRAIN["LightGBM Training"]
        EVAL["Chronological Validation & Test Evaluation"]
        ART["Saved Models · Metrics · Climatology"]
        INFER["Forecast Inference / Dashboard Integration"]
        ERA --> PRE --> TRAIN --> EVAL --> ART --> INFER
    end

    DB -. "Future live-data validation and adaptation" .-> PRE
    INFER -. "Forecast outputs after integration" .-> WEB
```

### IoT data flow

1. **Sensing:** BME680, DPS310, and TLV493D modules collect environmental and magnetic measurements.
2. **Node processing:** ESP32-WROOM-32 reads the sensors over I²C and prepares the sensor payload.
3. **Wireless transmission:** The node sends the payload through the RYLR896 LoRa module using UART-based communication.
4. **Reception:** A ground-station LoRa receiver receives the wireless packet and passes it to the receiver ESP32.
5. **Ground-station processing:** The Python application reads serial data, parses the JSON payload, and forwards the required data.
6. **Backend processing:** The Express API receives the HTTP request, validates/processes the reading, and stores it in MongoDB Atlas.
7. **Live visualization:** Socket.IO sends new readings to the React dashboard, where users can monitor current values and historical trends.

### Machine-learning data flow

1. **Historical data:** Hourly Open-Meteo ERA5 reanalysis data is used as the initial model-training source.
2. **Preprocessing:** Records are standardized, aligned to an hourly timeline, and prepared for feature generation.
3. **Feature engineering:** Lag tendencies, rolling statistics, cyclical time encodings, dew-point features, and climatology anomalies are generated.
4. **Training:** LightGBM regression and classification models are trained for short-term weather prediction tasks.
5. **Evaluation:** Models are evaluated using chronological train, validation, and unseen test periods.
6. **Inference and adaptation:** Saved model artifacts can be used by an inference layer. Validation against actual ESP32 observations is a necessary next step before treating the forecasts as operational sensor-based predictions.

## Hardware

### Sensor-node hardware

The sensor node is built around an ESP32-WROOM-32, three sensor modules, and a LoRa transceiver.

![Sensor node hardware](docs/images/sensor-node-hardware.jpg)

*Actual sensor-node hardware assembled for the project.*

For a component-labelled view:

![Annotated sensor node hardware](docs/images/sensor-node-hardware-annotated.png)

### Hardware components

| Component | Role |
|---|---|
| ESP32-WROOM-32 | Main microcontroller; handles sensor acquisition and node-side communication |
| BME680 | Measures temperature, relative humidity, pressure, and gas resistance |
| DPS310 | Dedicated barometric pressure and temperature sensing; supports altitude-related analysis |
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
| ML data processing | Python, pandas, NumPy |
| ML feature engineering | Time-series lag features, rolling statistics, cyclical encodings, climatology anomalies |
| ML models | LightGBM (regression and binary classification) |
| ML evaluation and calibration | scikit-learn, MAE, PR-AUC, Brier score, isotonic calibration |
| Model artifacts | Joblib |
| Historical weather data | Open-Meteo ERA5 reanalysis |
| Frontend hosting | Vercel |
| Backend hosting | Render |

## Dashboard Capabilities

The web application provides a centralized interface for observing environmental data from the connected sensor network.

- Live environmental readings from the active sensor node.
- Temperature, humidity, and atmospheric-pressure monitoring.
- Gas-resistance and magnetometer readings where available.
- Historical trend visualization.
- Node-oriented monitoring.
- Analytics, alerts, reports, and forecast sections in the dashboard interface.

The ML research pipeline adds predictive capabilities through separately trained models for temperature, humidity, pressure, and rain-event probability. Forecast outputs should be clearly identified by their data source and reference timestamp, particularly while historical ERA5 data is being used.

## Machine-Learning Pipeline

### Dataset

The initial training pipeline uses historical hourly weather data from **Open-Meteo ERA5 reanalysis**.

| Dataset property | Value |
|---|---:|
| Date range | 2016-11-01 to 2026-10-22 |
| Detected grid points | 25 |
| Hourly rows | 2,185,800 |
| Input resolution | Hourly |
| Data source | Open-Meteo ERA5 historical reanalysis |

The dataset contains weather variables including temperature, relative humidity, dew point, surface pressure, precipitation, wind speed, wind gusts, and cloud cover, along with timestamp and grid-location metadata.

**Important:** ERA5 is reanalysis data, not direct measurements from the project's ESP32 hardware. Its model scores are historical-data evaluation results and do not by themselves establish accuracy on the live sensor network.

### Preprocessing and feature engineering

The pipeline prepares hourly records and derives a set of **38 engineered features**.

| Feature group | Description |
|---|---|
| Current weather variables | Temperature, humidity, pressure, and dew point |
| Lag tendencies | Change relative to 1, 3, 6, and 12 hours earlier |
| Rolling statistics | Rolling standard deviation and range features |
| Time encodings | Cyclical hour-of-day and day-of-year representations |
| Climatology anomalies | Difference between current conditions and historical expected patterns |
| Derived feature | Dew-point depression |

Climatology is fitted using training-period data and smoothed across the annual cycle. This gives the model historical seasonal and time-of-day context without fitting the climatology on the test period.

### Model design

The current implemented training pipeline uses **LightGBM** and trains 11 models.

| Task | Targets | Horizons | Models |
|---|---|---|---:|
| Regression | Temperature, humidity, pressure | 1h, 3h, 6h | 9 LightGBM regressors |
| Rain-event classification | Rain event probability | 1h, 3h | 2 LightGBM classifiers |
| **Total** | | | **11 models** |

- Regression models predict the future change in the target variable relative to its current value.
- Rain classifiers estimate the probability of a rain event, defined using a precipitation threshold of at least 0.1 mm during the target window.
- Isotonic regression is used to calibrate rain probabilities using validation predictions.

### Training and evaluation strategy

A chronological split is used to avoid randomly mixing earlier and later observations.

| Dataset partition | Period |
|---|---|
| Training | Through October 2023 |
| Validation | November 2023 – October 2024 |
| Test | November 2024 onward |

Validation data supports early stopping and probability calibration. Final metrics are calculated on the later, unseen test period.

### Regression results

The regression task is evaluated using Mean Absolute Error (MAE). The skill score compares the model's MAE against a zero-change baseline, which predicts no change from the current weather value.

**Lower MAE is better; higher skill is better.**

| Target | Forecast horizon | Model MAE | Zero-change baseline MAE | Skill |
|---|---:|---:|---:|---:|
| Temperature (°C) | 1 hour | 0.389 | 0.980 | 0.603 |
| Temperature (°C) | 3 hours | 0.654 | 2.462 | 0.734 |
| Temperature (°C) | 6 hours | 0.798 | 4.317 | 0.815 |
| Humidity (percentage points) | 1 hour | 1.912 | 3.354 | 0.430 |
| Humidity (percentage points) | 3 hours | 3.330 | 7.729 | 0.569 |
| Humidity (percentage points) | 6 hours | 4.175 | 12.987 | 0.679 |
| Pressure (hPa) | 1 hour | 0.206 | 0.508 | 0.594 |
| Pressure (hPa) | 3 hours | 0.337 | 1.291 | 0.739 |
| Pressure (hPa) | 6 hours | 0.467 | 1.856 | 0.748 |

### Rain-event classification results

Rain prediction is a classification task. The output is the estimated probability of a rain event in the target time window, not a rainfall amount.

| Metric | 1-hour rain event | 3-hour rain event |
|---|---:|---:|
| Test-set event base rate | 0.183 | 0.237 |
| PR-AUC | 0.802 | 0.858 |
| Brier skill | 0.549 | 0.600 |
| Recall at 10% false-positive rate | 0.851 | 0.871 |

### Interpreting the results

- The regression models achieved positive skill relative to the zero-change baseline for all reported targets and horizons.
- Rain-event classifiers achieved PR-AUC scores of 0.802 (1h) and 0.858 (3h) on the historical test set.
- These are preliminary results on ERA5 reanalysis data. They are not proof of real-world forecast accuracy for the physical sensor nodes.
- Stronger baselines, such as climatology-aware forecasting, and validation against live ESP32 readings are important next steps.

> **Model comparison note:** LightGBM is the model family with completed, recorded evaluation metrics above. XGBoost experimentation is separate; no XGBoost score is presented here as a measured result until its training run and evaluation are completed.

## Communication Experiment

The project presentation reports LoRa packet-reception tests at distances of **3 m, 10 m, 50 m, 100 m, 200 m, 300 m, and 350 m**. The reported packet delivery ratio was 100% at each tested distance for the finite packet samples used.

The presentation also reports RSSI, SNR, and packet interarrival measurements. These results describe the tested setup and conditions; they should not be interpreted as a guaranteed operating range or universal reliability figure. Further repeated testing under different obstruction and environmental conditions is required.

## Repository Scope and Development Status

The deployed `main` branch contains the web application and IoT telemetry pipeline. The ML training work is developed separately and includes the historical-data preprocessing, feature engineering, training, evaluation, and model artifacts workflow.

This README documents both parts of the overall project, while distinguishing the currently deployed monitoring application from the ML research pipeline. Historical model evaluation should not be confused with a fully validated, live-sensor forecasting deployment.

## Getting Started

For the deployed monitoring application, you will need:

- Node.js and npm for the backend and frontend.
- Python for the ground-station application.
- A MongoDB Atlas connection string, or another configured MongoDB deployment.
- The required environment variables for the backend and frontend.
- ESP32 sensor-node and LoRa receiver hardware for live hardware ingestion.

For ML experimentation, you will additionally need:

- Python and the dependencies used by the ML scripts.
- The historical dataset at the path expected by the training pipeline.
- The training and evaluation scripts and feature-engineering module.

Use the setup instructions and scripts in the respective `frontend`, `backend`, ground-station, and ML directories. Do not commit `.env` files, database credentials, API secrets, datasets, virtual environments, or other private/generated files unless intentionally required.

## Project Objectives

- Build a cost-conscious and modular environmental monitoring solution.
- Collect multiple environmental parameters from distributed sensor nodes.
- Use LoRa for long-range, low-power wireless communication.
- Forward sensor observations through a ground station to a cloud backend.
- Store readings for historical analysis.
- Provide a real-time web interface for monitoring and visualization.
- Develop machine-learning models for short-term temperature, humidity, pressure, and rain-event prediction.
- Evaluate models using chronological validation and unseen historical test data.
- Establish a path toward validating and adapting predictions with real sensor observations.

## Limitations and Future Work

- Expand multi-node deployment, scheduling, and queueing.
- Perform longer-duration packet-delivery tests under varied obstruction conditions.
- Validate historical-data models against accumulated live ESP32 observations.
- Compare LightGBM with additional model families using the same data splits, features, and evaluation protocol.
- Strengthen forecasting baselines and monitor prediction error and data drift.
- Integrate inference into the deployed application only after validating the model and clearly labelling forecast source and reference time.
- Add PM2.5 and PM10 environmental sensors.
- Explore LoRa mesh networking for multi-hop transmission.
- Improve energy management and evaluate solar/MPPT support.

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
*From distributed sensing to real-time environmental awareness and predictive intelligence.*

</div>
