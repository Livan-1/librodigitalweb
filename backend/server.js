const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

// Las PKs no son AUTO_INCREMENT, se calcula el siguiente id disponible
async function nextId(conn, table, idCol) {
  const [[row]] = await conn.query(
    `SELECT COALESCE(MAX(\`${idCol}\`), 0) + 1 AS id FROM \`${table}\``
  );
  return row.id;
}

app.get('/api/organizations', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT OrganizationId, Name FROM Organization ORDER BY Name'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/roles', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT RoleId, Name FROM Role ORDER BY Name'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/ref/person-id-systems', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT RefPersonIdentificationSystemId AS id, Description AS label FROM RefPersonIdentificationSystem ORDER BY Description'
    );
    res.json(rows);
  } catch (e) {
    // si la tabla de referencia está vacía el frontend muestra un campo de texto
    res.json([]);
  }
});

app.get('/api/matriculas', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        p.PersonId,
        p.FirstName,
        p.LastName,
        p.Birthdate,
        pi.Identifier,
        o.Name        AS Organizacion,
        r.Name        AS Rol,
        opr.EntryDate,
        opr.OrganizationPersonRoleId,
        kse.StudentListNumber,
        kse.active
      FROM Person p
      JOIN OrganizationPersonRole opr ON p.PersonId = opr.PersonId
      JOIN K12StudentEnrollment kse   ON opr.OrganizationPersonRoleId = kse.OrganizationPersonRoleId
      JOIN Organization o             ON opr.OrganizationId = o.OrganizationId
      JOIN Role r                     ON opr.RoleId = r.RoleId
      LEFT JOIN PersonIdentifier pi   ON p.PersonId = pi.PersonId
      ORDER BY p.PersonId DESC
    `);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/organizations', async (req, res) => {
  const { Name, ShortName } = req.body;
  if (!Name) return res.status(400).json({ error: 'El nombre es obligatorio' });

  const conn = await pool.getConnection();
  try {
    const id = await nextId(conn, 'Organization', 'OrganizationId');
    await conn.query(
      'INSERT INTO Organization (OrganizationId, Name, ShortName, RecordStartDateTime) VALUES (?, ?, ?, NOW())',
      [id, Name, ShortName || null]
    );
    res.json({ message: `Escuela "${Name}" creada con éxito`, id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  } finally {
    conn.release();
  }
});

app.post('/api/roles', async (req, res) => {
  const { Name, RefJurisdictionId } = req.body;
  if (!Name) return res.status(400).json({ error: 'El nombre del rol es obligatorio' });

  const conn = await pool.getConnection();
  try {
    const id = await nextId(conn, 'Role', 'RoleId');
    await conn.query(
      'INSERT INTO Role (RoleId, Name, RefJurisdictionId, RecordStartDateTime) VALUES (?, ?, ?, NOW())',
      [id, Name, RefJurisdictionId || null]
    );
    res.json({ message: `Rol "${Name}" creado con éxito`, id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  } finally {
    conn.release();
  }
});

// Inserta en orden respetando las FK: Person → PersonIdentifier → OrganizationPersonRole → K12StudentEnrollment + RoleStatus
app.post('/api/matricula', async (req, res) => {
  const {
    FirstName, MiddleName, LastName, Birthdate,
    Identifier, RefPersonIdentificationSystemId,
    OrganizationId, RoleId, EntryDate,
    StudentListNumber,
    StatusStartDate,
  } = req.body;

  if (!LastName) return res.status(400).json({ error: 'El apellido es obligatorio' });
  if (!OrganizationId) return res.status(400).json({ error: 'Debes seleccionar una escuela' });
  if (!RoleId) return res.status(400).json({ error: 'Debes seleccionar un rol' });
  if (!RefPersonIdentificationSystemId) return res.status(400).json({ error: 'El sistema de identificación es obligatorio' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const personId = await nextId(conn, 'Person', 'PersonId');
    await conn.query(
      `INSERT INTO Person (PersonId, FirstName, MiddleName, LastName, Birthdate, RecordStartDateTime)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [personId, FirstName || null, MiddleName || null, LastName, Birthdate || null]
    );

    const personIdentifierId = await nextId(conn, 'PersonIdentifier', 'PersonIdentifierId');
    await conn.query(
      `INSERT INTO PersonIdentifier (PersonIdentifierId, PersonId, Identifier, RefPersonIdentificationSystemId, RecordStartDateTime)
       VALUES (?, ?, ?, ?, NOW())`,
      [personIdentifierId, personId, Identifier || null, RefPersonIdentificationSystemId]
    );

    const oprId = await nextId(conn, 'OrganizationPersonRole', 'OrganizationPersonRoleId');
    await conn.query(
      `INSERT INTO OrganizationPersonRole (OrganizationPersonRoleId, OrganizationId, PersonId, RoleId, EntryDate, RecordStartDateTime)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [oprId, OrganizationId, personId, RoleId, EntryDate || null]
    );

    // K12StudentEnrollment usa OrganizationPersonRoleId como PK propia
    await conn.query(
      `INSERT INTO K12StudentEnrollment (OrganizationPersonRoleId, StudentListNumber, RecordStartDateTime, active)
       VALUES (?, ?, NOW(), 1)`,
      [oprId, StudentListNumber || null]
    );

    const roleStatusId = await nextId(conn, 'RoleStatus', 'RoleStatusId');
    await conn.query(
      `INSERT INTO RoleStatus (RoleStatusId, OrganizationPersonRoleId, StatusStartDate, RecordStartDateTime)
       VALUES (?, ?, ?, NOW())`,
      [roleStatusId, oprId, StatusStartDate || new Date()]
    );

    await conn.commit();
    res.json({
      message: '¡Matrícula registrada con éxito!',
      personId,
      organizationPersonRoleId: oprId,
    });
  } catch (e) {
    await conn.rollback();
    res.status(500).json({ error: e.message });
  } finally {
    conn.release();
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () =>
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`)
);
