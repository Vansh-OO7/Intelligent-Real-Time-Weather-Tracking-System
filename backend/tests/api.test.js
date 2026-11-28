const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const app = require("../src/app");

let server;
let baseUrl;

test.before(async () => {
    await new Promise((resolve) => {
        server = http.createServer(app);
        server.listen(0, "127.0.0.1", () => {
            const port = server.address().port;
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

test.after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
});

test("GET / returns 200 with API overview", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.endpoints);
    assert.ok(body.endpoints.forecast);
    assert.ok(body.endpoints.analytics);
});

test("GET /health returns 200 OK", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.message.includes("running"));
});

test("POST /api/v1/sensor-data rejects payload with missing required fields", async () => {
    const res = await fetch(`${baseUrl}/api/v1/sensor-data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId: "NODE01" }) // missing temperature, humidity, pressure, gasResistance
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.ok(body.message.includes("Missing required sensor fields"));
});

test("GET /api/v1/reports/evaluation returns model evaluation metrics from disk", async () => {
    const res = await fetch(`${baseUrl}/api/v1/reports/evaluation`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.available);
    assert.ok(Array.isArray(body.data.data));
    assert.ok(body.data.data.length > 0);
    // Verify columns from evaluation_report.csv
    const firstRow = body.data.data[0];
    assert.ok("target" in firstRow);
    assert.ok("season" in firstRow);
});

test("GET /api/v1/ml/status handles ML service state gracefully", async () => {
    const res = await fetch(`${baseUrl}/api/v1/ml/status`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok("status" in body.data);
    assert.ok("serviceAvailable" in body.data);
});

test("POST /api/v1/forecast/ingest rejects invalid payload missing predictions", async () => {
    const res = await fetch(`${baseUrl}/api/v1/forecast/ingest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "historical_dataset", nodeId: "GRID_00" })
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.ok(body.error.includes("missing predictions"));
});
