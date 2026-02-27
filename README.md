# NetMoN - Network Insight Dashboard

A modern, full-stack network monitoring dashboard built with React, Express, and PostgreSQL. Features real-time network scanning using Angry IP Scanner integration.

##  Getting Started

To run this project on another machine, follow these steps exactly.

### 1. System Requirements

Ensure the following are installed on your system:
- **Node.js** (v18.0.0 or higher)
- **PostgreSQL** (v16 Recommended)
- **Java Runtime Environment (JRE)** (Required for the network scanner)

### 2. Install Angry IP Scanner

The dashboard uses **Angry IP Scanner** (CLI) for network discovery.

- **macOS**: `brew install --cask angry-ip-scanner`
- **Windows**: 
  1. Download the 64-bit Executable (`.exe`) or ZIP from [angryip.org](https://angryip.org/download/).
  2. If using the ZIP, extract it to a folder (e.g., `C:\tools\ipscan`).
  3. Note the path to `ipscan.exe` for the configuration step below.
- **Other OS**: Download from [angryip.org](https://angryip.org/download/).

### 3. Setup the Database

1. Start your PostgreSQL service.
   - **Windows**: Use the "Services" app or `pg_ctl`.
   - **macOS**: `brew services start postgresql`
2. Create a new database named `network_dashboard`:
   - Using **psql** or **pgAdmin**:
   ```sql
   CREATE DATABASE network_dashboard;
   ```

### 4. Configuration

1. Create a `.env` file in the root directory.
2. Add the following variables:

```env
DATABASE_URL=postgresql://<username>:<password>@localhost:5432/network_dashboard
SESSION_SECRET=your_secret_key_here

# WINDOWS ONLY: Path to your ipscan.exe
# IPSCAN_PATH=C:\path\to\ipscan.exe
```

*Note: On Windows, use double backslashes in the path (e.g., `C:\\tools\\ipscan.exe`) or forward slashes.*

### 5. Installation

Open your terminal (Terminal on macOS, PowerShell or Command Prompt on Windows) and run:

```bash
# Install dependencies
npm install

# Push the database schema
npm run db:push
```

### 6. Run the Application

```bash
# Start in development mode
npm run dev
```

Open [http://localhost:5001](http://localhost:5001) in your browser.

##  Features

- **Real-time Discovery**: Scan your local subnet for active devices.
- **Analytics Dashboard**: Visualize network health and device distribution.
- **Device Management**: Track IP/MAC addresses, response times, and status history.
- **Secure Auth**: Session-based authentication for administrators.
