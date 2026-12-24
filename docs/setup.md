# Setup Instructions for OpsMind Dashboard

Follow these steps to set up and run the project on a new system:

### Prerequisite
Ensure you have **Node.js** (v18.x or higher) installed on your system.

---

### Step 1: Clone the Repository
Clone the repository using Git and navigate to the directory:
```bash
git clone https://github.com/abhinav761/opsmind-dashboard.git
cd opsmind-dashboard
```

---

### Step 2: Install Dependencies
Install all package dependencies:
```bash
npm ci
```

---

### Step 3: Create the Environment File
Create a new file named `.env` in the root of the project and paste the following keys:

```env
VITE_SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<YOUR_PUBLISHABLE_KEY>
```

---

### Step 4: Run the Development Server
Start the local server. Vite will host the app (usually on port `8080` or `8081`):
```bash
npm run dev
```
Open your browser and navigate to the printed URL (e.g., `http://localhost:8081/`).

---

### Additional Commands

* **Build for Production**:
  ```bash
  npm run build
  ```
* **Preview Production Build locally**:
  ```bash
  npm run preview
  ```
* **Check for Lint Errors**:
  ```bash
  npm run lint
  ```

---

## 📡 Realtime WebSockets & Supabase Integration

This application relies on Supabase for data hosting and uses a WebSocket telemetry stream for real-time dashboard updates (such as live logs, CPU/memory metrics, deployments, and alerts).

### 1. Connection Architecture
- **API and Authentication**: The app uses `@supabase/supabase-js` to connect to Supabase database tables using the `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` credentials in your `.env` file.
- **WebSocket Telemetry Stream**: Real-time server telemetry is streamed via a custom Supabase Edge Function (`telemetry-stream`). The client connects to it using the WebSocket protocol:
  ```
  wss://<YOUR_SUPABASE_REFERENCE_ID>.supabase.co/functions/v1/telemetry-stream?access_token=<SESSION_ACCESS_TOKEN>
  ```
  This WebSocket feed updates the **Dashboard**, **Activity**, and **Architecture** visualization components instantly.

### 2. Local Supabase Setup (Optional)
If you want to run the database, realtime features, and edge functions locally instead of the hosted cloud instance:

1. **Install Supabase CLI**:
   Ensure Docker is installed, then install the Supabase CLI globally:
   ```bash
   npm install -g supabase
   ```
2. **Initialize & Start Supabase locally**:
   ```bash
   npx supabase start
   ```
   This will boot local Docker containers running PostgreSQL, PostgREST, Auth, Realtime, and Storage.
3. **Deploy Database Tables & Migrations**:
   The schema and sample seed data are located in the `/supabase/migrations` folder and will automatically run on local start. If not, reset it:
   ```bash
   npx supabase db reset
   ```
4. **Run local Edge Functions**:
   Deploy or run the `telemetry-stream` function locally:
   ```bash
   npx supabase functions serve telemetry-stream
   ```
5. **Update `.env`**:
   Point your local app's environment variables to the local endpoint (provided in the console output when you start the CLI):
   ```env
   VITE_SUPABASE_URL=http://127.0.0.1:54321
   VITE_SUPABASE_PUBLISHABLE_KEY=<LOCAL_PUBLISHABLE_KEY>
   ```

### 3. Realtime Telemetry Simulation (How it works)
The application has a built-in client-side simulator loop (`useTelemetrySimulator.ts`) that runs automatically when the dashboard is open in a browser:
- **Leader Election**: It elects a single leader among all open browser tabs (using `localStorage`) to prevent duplicate writes.
- **Auto Ingestion**: The leader automatically inserts simulated system metrics, logs, incidents, and deployment events into your Supabase database every few seconds.
- **WebSocket Broadcast**: Supabase replication detects these database insertions and relays them in real-time to all connected WebSocket clients via the Deno edge function.

### 4. Verification & Testing Commands
The stream function validates a signed-in user's session access token. An API key alone cannot authorize the connection. Inspect the WebSocket handshake in browser developer tools. A missing or expired token returns HTTP 401. Keep tokens out of screenshots and logs.
