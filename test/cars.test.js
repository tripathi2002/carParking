const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'car-parking-test-'));
const tmpDataFile = path.join(tmpDir, 'cars.json');
const seedCars = [
  { id: 4, plate: 'SSS - 123', color: 'Brown', entrance: '2023-02-08T09:24:59.431Z' },
  { id: 5, plate: 'DSS - 123', color: 'Blue', entrance: '2023-02-08T09:28:37.446Z' }
];
fs.writeFileSync(tmpDataFile, JSON.stringify(seedCars), 'utf-8');
process.env.CARS_DATA_FILE = tmpDataFile;

const app = require('../index');

describe('Car Parking API', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('lists existing cars', async () => {
    const res = await fetch(`${baseUrl}/cars`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.cars.length, 2);
    assert.equal(body.data.cars[0].id, 4);
  });

  it('returns a single car by id and 404 for unknown id', async () => {
    const okRes = await fetch(`${baseUrl}/cars/4`);
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.data.car.plate, 'SSS - 123');

    const missRes = await fetch(`${baseUrl}/cars/999`);
    assert.equal(missRes.status, 404);
  });

  it('rejects missing or short plate on POST /cars', async () => {
    const res = await fetch(`${baseUrl}/cars`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate: 'AB', color: 'Red' })
    });
    assert.equal(res.status, 400);
  });

  it('creates a car with formatted plate and deletes it', async () => {
    const createRes = await fetch(`${baseUrl}/cars`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate: 'ABC987', color: 'Black' })
    });
    assert.equal(createRes.status, 200);

    const getRes = await fetch(`${baseUrl}/cars/6`);
    assert.equal(getRes.status, 200);
    const created = await getRes.json();
    assert.equal(created.data.car.plate, 'ABC - 987');

    const delRes = await fetch(`${baseUrl}/cars/6`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const delMissing = await fetch(`${baseUrl}/cars/6`, { method: 'DELETE' });
    assert.equal(delMissing.status, 404);
  });
});
