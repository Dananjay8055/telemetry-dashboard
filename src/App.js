import "./App.css";
import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

function App() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = () => {
      fetch("http://127.0.0.1:8000/stats")
        .then((res) => {
          if (!res.ok) {
            throw new Error("Cannot connect to backend");
          }
          return res.json();
        })
        .then((json) => {
          setData(json);
          setError("");

          const compression =
            json.raw_rate > 0
              ? (json.compressed_rate / json.raw_rate) * 100
              : 0;

          setHistory((prev) => {
            const updated = [
              ...prev,
              {
                time: new Date().toLocaleTimeString(),
                raw: json.raw_rate,
                compressed: Number(compression.toFixed(2)),
                latency: json.avg_latency || 0
              }
            ];

            if (updated.length > 50) {
              updated.shift();
            }

            return updated;
          });
        })
        .catch((err) => {
          console.error(err);
          setError(err.message);
        });
    };

    fetchData();

    const interval = setInterval(fetchData, 1000);

    return () => clearInterval(interval);
  }, []);

  if (error) {
    return (
      <div className="container">
        <h2>Error</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container">
        <h2>Loading Dashboard...</h2>
      </div>
    );
  }

  const reduction = data.raw_bytes
    ? (100 * (1 - data.compressed_bytes / data.raw_bytes)).toFixed(2)
    : "0.00";

  return (
    <div className="container">

      <h1>Adaptive Observability Dashboard</h1>

      <div className="cards">

        <div className="card">
          <h3>Raw Bandwidth</h3>
          <h2>{data.raw_bytes} B</h2>
        </div>

        <div className="card">
          <h3>Compressed</h3>
          <h2>{data.compressed_bytes} B</h2>
        </div>

        <div className="card">
          <h3>Reduction</h3>
          <h2>{reduction}%</h2>
        </div>

        <div className="card">
          <h3>Sampling Rate</h3>
          <h2>{Number(data.sampling_rate).toFixed(2)}</h2>
        </div>

        <div className="card">
          <h3>Traffic/sec</h3>
          <h2>{data.raw_rate} B/s</h2>
        </div>

        <div className="card">
          <h3>System Status</h3>
          <h2
            style={{
              color: data.last_anomaly ? "red" : "green"
            }}
          >
            {data.last_anomaly ? "Anomaly" : "Healthy"}
          </h2>
        </div>

      </div>

      <div className="chart">

        <h2>Raw Bandwidth vs Compression</h2>

        <ResponsiveContainer width="100%" height={350}>

          <LineChart data={history}>

            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis
              yAxisId="left"
              label={{
                value: "Bytes/sec",
                angle: -90,
                position: "insideLeft"
              }}
            />

            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 100]}
              label={{
                value: "Compression %",
                angle: 90,
                position: "insideRight"
              }}
            />

            <Tooltip />

            <Legend />

            <Line
              yAxisId="left"
              type="monotone"
              dataKey="raw"
              stroke="#ff4d4d"
              strokeWidth={3}
              dot={false}
              name="Raw Bandwidth"
              isAnimationActive={false}
            />

            <Line
              yAxisId="right"
              type="monotone"
              dataKey="compressed"
              stroke="#0088ff"
              strokeWidth={3}
              dot={false}
              name="Compression %"
              isAnimationActive={false}
            />

          </LineChart>

        </ResponsiveContainer>

      </div>

      <div className="chart">

        <h2>Average Latency</h2>

        <ResponsiveContainer width="100%" height={300}>

          <LineChart data={history}>

            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis />

            <Tooltip />

            <Legend />

            <Line
              type="monotone"
              dataKey="latency"
              stroke="#ff9900"
              strokeWidth={3}
              dot={false}
              name="Latency (ms)"
              isAnimationActive={false}
            />

          </LineChart>

        </ResponsiveContainer>

      </div>

      <div className="bottom">

        <div className="info">
          <h3>Focus Services</h3>

          <p>
            {data.focus_services?.length
              ? data.focus_services.join(", ")
              : "None"}
          </p>
        </div>

        <div className="info">
          <h3>Last Anomaly</h3>

          <p>{data.last_anomaly || "None"}</p>
        </div>

      </div>

    </div>
  );
}

export default App;