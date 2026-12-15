# Orchid Management System (OMS)

[![Version](https://img.shields.io/badge/version-2.6.0-blue.svg?style=flat-square)](https://github.com/)
[![Runtime](https://img.shields.io/badge/runtime-Google%20Apps%20Script%20(V8)-4285F4?style=flat-square&logo=google)](https://developers.google.com/apps-script)
[![Architecture](https://img.shields.io/badge/stack-GAS%20%7C%20HTML5%20%7C%20CSS3-orange?style=flat-square)](https://github.com/)
[![Hardware](https://img.shields.io/badge/telemetry-Govee%20%7C%20AC%20Infinity-2EA44F?style=flat-square)](https://github.com/)
[![License: Dual MIT / CC](https://img.shields.io/badge/License-MIT%20%2F%20CC%20BY--NC--SA%204.0-lightgrey.svg?style=flat-square)](https://creativecommons.org/licenses/by-nc-sa/4.0/)
[![Archival Status](https://img.shields.io/badge/status-active%20archive-emerald.svg?style=flat-square)](https://thepottedhistorian.com)

**Archivist & Developer:** R. Short (*Ailís inghean Uí Riagáin*)  
**Affiliations:** The Potted Historian | Mystic Oaks Trading Co. | SCA Barony of the Sacred Stone  

---

## 📋 Project Overview

### What It Does
The **Orchid Management System (OMS)** is a custom web-integrated application built on Google Workspace and Google Apps Script to manage a living collection of 70+ specimen orchids, automate routine care tracking, and monitor indoor growing environments in real time.

### Why I Built It
Managing a diverse orchid collection across multiple climate-controlled cabinets requires tracking individual watering schedules, fertilizer mixes, repotting histories, bloom cycles, and daily temperature and humidity swings. Manual spreadsheets quickly become fragmented and hard to navigate at scale. I built OMS to serve as a centralized, single-source-of-truth dashboard that automates repetitive data entry, pulls live environmental readings from smart sensors, and gives every plant a dedicated historical record.

### Key Features
* **Automated Plant Inventory:** Generates sequential accession IDs upon intake and automatically builds linked tracking sheets from master templates.
* **Care & Bloom Cycle Logging:** Standardizes records for watering, nutrient strength (EC/PPM/pH), repotting media, spike initiation, and blooming milestones.
* **Live Environmental Monitoring:** Automatically pulls temperature and humidity data three times daily from Govee sensors and AC Infinity grow-cabinet controllers.
* **Custom Web App & Navigation:** A dark-mode web interface (*The Potted Ledger*) paired with Google Workspace views that lets users filter specimens, open specimen passports, run batch operations, and review historical records.
* **Division & Lineage Tracking:** Maps keikis, offsets, and divisions back to their parent plants to preserve clonal history.
* **Built-In Performance Cleanup:** Automatically archives rolling 30-day climate logs and removes temporary calculation tabs to keep workbook performance fast.

### My Role
I designed, developed, tested, and maintain the entire system using a combination of traditional web and script development, independent botanical research, and AI-assisted coding workflows. My work spans defining the data schema, building the custom web interface and specimen views, writing the Google Apps Script API and Google Drive integrations, and maintaining the production environment.

---

## 📸 Interface & Dashboard Previews

* **Main Web App Inventory (*The Potted Ledger*):**  
  ![Main Web App Inventory](docs/images/oms-webapp-inventory.png)

* **Specimen Passport & Care Chronicles:**  
  ![Specimen Passport and Care Chronicles](docs/images/oms-specimen-passport.png)

* **Bulk Operations Command Center:**  
  ![Bulk Operations Command Center](docs/images/oms-bulk-actions.png)

* **Specimen Photo Gallery Modal:**  
  ![Specimen Photo Gallery Modal](docs/images/oms-photo-gallery-modal.png)

* **Formatted Specimen Record Export:**  
  ![Formatted Specimen Record Export](docs/images/oms-specimen-export.png)

* **Google Drive Specimen Photo Folders:**  
  ![Google Drive Specimen Photo Folders](docs/images/oms-drive-photo-folders.png)

* **Google Drive Specimen Photo Files:**  
  ![Google Drive Specimen Photo Files](docs/images/oms-drive-specimen-photos.png)

* **Google Sheets Climate & Telemetry Log:**  
  ![Google Sheets Climate and Telemetry Log](docs/images/oms-sheets-telemetry.png)

---

## 📜 System Architecture Overview
Under the hood, OMS operates as an environmental and phenological "Digital Twin," unifying real-time grow cabinet telemetry, automated inventory provisioning, and archival logging workflows into a consolidated Google Workspace ecosystem.

Rather than relying on passive log sheets, OMS bridges physical hardware automation (including multi-zone microclimate chambers, smart humidification, and precision thermal sensors) with structured cloud data pipelines, establishing reproducible baselines for specimen health, bloom induction, and vegetative cycles.

---

## 🔬 Hardware Ecosystem & Climate Telemetry

~~~text
[ Govee Wi-Fi/BLE Sensors ]  ──┐
                               ├──> [ Cloud / Local Hubs ] ──> [ Apps Script Ingestion ] ──> [ Master Workbook ]
[ AC Infinity Controllers ]   ──┘          ▲
[ CloudForge Ultrasonic ]     ─────────────┘
~~~

The system ingests and correlates microclimate telemetry across multiple modified indoor enclosures, isolating diurnal temperature drops, humidity stability, and vapor pressure deficit (VPD) metrics.

### 1. Controlled Enclosure Array
- **IKEA Milsbo Enclosure:** Houses intermediate-to-warm epiphytes and mounted specimens, optimized for directional airflow, sealed gasket retention, and overhead full-spectrum LED arrays.
- **IKEA Rudsta Cabinet A:** Configured for high-light taxa and micro-species requiring elevated ambient daytime temperatures and moderate night drops.
- **IKEA Rudsta Cabinet B:** Dedicated humidified propagation and recovery chamber tuned for seedling acclimation, back-bulb prop staging, and sensitive keikis.
- **Micro-Habitat & Lizard Terrarium:** Specialized vivarium monitoring tracking shared ambient warmth, humidity gradients, and biological baseline stability.

### 2. Instrumentation & Atmospheric Control
- **Govee Wi-Fi/BLE Sensor Grid:** High-precision thermo-hygrometers logging multi-point canopy and root-zone conditions. Programmatic data acquisition triggers at **09:00, 15:00, and 21:00 EST** daily to sample key photoperiod transitions and diurnal variance.
- **AC Infinity Intelligent Controllers:** Central environmental logic governing automated exhaust sweeps, intake velocity, and dynamic circulation fans to prevent boundary-layer stagnation.
- **AC Infinity CloudForge Series Ultrasonic Foggers:** Targeted VPD humidification delivering sub-micron vapor profiles, synchronized with canopy air circulation to maintain targeted saturation without leaf-surface moisture accumulation.
- **30-Day Rolling Ingestion Engine:** Time-series arrays aggregate incoming telemetry into rolling 30-day buffers, computing running averages for high/low thresholds while archiving monthly baselines to mitigate worksheet bloat.

---

## 🚀 Core Engine Capabilities

### 1. Automated Specimen Provisioning & Accessioning
- **Sequential ID & Direct Sheet Linking:** Automatically provisions sequential integer IDs (e.g., 1, 2, 3...) upon intake, dynamically hyperlinking each master entry directly to its dedicated specimen tracking tab.
- **Automated Tab Scaffolding:** Clones optimized specimen tracking sheets from master templates, provisioning custom data validation rules, chart embeds, and historical log matrices.
- **Keiki & Division Tracking:** Propagule registry dynamically maps divisions, offsets, and keikis back to their parent accession record, retaining clonal lineage and vegetative provenance.

### 2. Phenological Lifecycle & Maintenance Logging
- **Watering & Nutrient Regimens:** Standardized data entry points tracking electrical conductivity (EC), TDS/PPM, pH adjustments, and fertilizer rotation schedules.
- **Phenology Tracking:** Event-driven logging for root tip emergence, leaf sheath development, spike initiation, bud count, anthesis, and post-bloom senescence.
- **Repotting Audits:** Substrate degradation tracking, root bound index scoring, and media recipe logging (orchiata bark, sphagnum, tree fern fiber, perlite, and mounted cork).

### 3. Google Sheets Memory Management & Sheet Recycling
- **Cell Quota Defense:** Google Sheets imposes hard limits on workbook cell counts and formula calculations. OMS employs an automated structural garbage collector.
- **Temporary Tab Decommissioning:** Transient operational sheets (`TMP_*`) generated during batch imports or scheduled calculations are safely scrubbed, unlinked, and decommissioned.
- **Batch Processing:** Array-driven read/write patterns minimize round-trip API calls, bypassing standard spreadsheet latency.

### 4. Custom Web App & Navigator Interface (UI/UX)
- **HTML5/CSS3 Webview:** An integrated web and sidebar interface running within the Google Workspace environment.
- **Contextual View Switching:** Single-click routing between **Inventory**, **Specimen Passports**, **Bulk Operations**, **Photo Galleries**, **Specimen Exports**, and **Historical Archives** without requiring manual workbook tab navigation.
- **Specimen Quick-Search:** Real-time client-side filter engine to immediately locate accessions by genus, species, grex, award status, or enclosure location.

---

## 🛠️ Security, Configuration & Deployment

### Environment Requirements
- **Runtime:** Google Apps Script (Chrome V8 Runtime)
- **Host Platform:** Google Sheets / Google Drive
- **Integrations:** Govee Cloud API, AC Infinity Telemetry Interfaces, Custom Webhooks

### Configuration via PropertiesService
To protect personal access tokens, local IP endpoints, and internal folder structures, this codebase strictly isolates credentials from the script logic:

~~~javascript
// Example: Setting Script Properties via GAS IDE
function configureEnvironment() {
  PropertiesService.getScriptProperties().setProperties({
    'GOVEE_API_KEY': 'YOUR_KEY_HERE',
    'ROOT_FOLDER_ID': 'YOUR_DRIVE_FOLDER_ID',
    'ARCHIVE_SHEET_ID': 'YOUR_ARCHIVE_SPREADSHEET_ID',
    'LOG_LEVEL': 'INFO'
  });
}
~~~

- **Zero-Footprint Sanitization:** No proprietary IDs, tokens, or webhook endpoints are hard-coded in the public source.
- **Batch Array Operations:** All range read/write operations utilize 0-indexed relational object mapping to ensure high execution speeds and prevent script timeout exceptions.

---

## 🌿 Technical Directory & Data Structure

~~~text
├── src/
│   ├── appsscript.json            # Manifest file declaring OAuth scopes and V8 runtime
│   ├── config/
│   │   └── Environment.js         # PropertiesService wrapper and global constants
│   ├── telemetry/
│   │   ├── GoveeClient.js         # API integration, diurnal fetch logic (09/15/21 hrs)
│   │   ├── ACInfinitySync.js      # Controller and CloudForge integration hooks
│   │   └── RollingBuffer.js       # 30-day time-series data pruning and aggregation
│   ├── inventory/
│   │   ├── ProvisioningEngine.js  # Accession ID generator and tab builder
│   │   ├── KeikiRegistry.js       # Division lineage and relationship mapper
│   │   └── MaintenanceLogger.js   # Hydration, feed, and bloom cycle trackers
│   ├── ui/
│   │   ├── Sidebar.html           # HTML5/CSS3 custom navigation panel
│   │   ├── SidebarStyles.html     # Responsive styles for Google Workspace UI
│   │   └── SidebarScript.html     # Client-side filtering and event listeners
│   └── maintenance/
│       └── SheetRecycler.js       # Quota protection and TMP_ tab cleanup logic
└── README.md
~~~

---

## ⚖️ Copyright & Dual Licensing

~~~text
Copyright (c) 2026 R. Short (The Potted Historian)
All rights reserved regarding schema designs, proprietary workflows, and archival structure.
~~~

This repository is dual-licensed to accommodate both open-source automation utility and proprietary data rights:

- **Source Code & Automation Engines:** Licensed under the [MIT License](https://opensource.org/licenses/MIT). You are free to fork, adapt, and run the automation code for personal or educational use.
- **System Architecture, Database Schemas & Archival Documentation:** Licensed under [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/). Commercial redistribution, hosted commercial services, or unauthorized resale of this framework is strictly prohibited.
