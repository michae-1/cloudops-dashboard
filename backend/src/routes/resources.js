const express = require('express');
const pool = require('../config/database');

const router = express.Router();

const allowedStatuses = [
  'active',
  'inactive',
  'maintenance',
  'unknown'
];

const fieldRules = {
  name: { max: 150, required: true },
  resource_type: { max: 50, required: true },
  provider: { max: 50, nullable: true },
  region: { max: 100, nullable: true },
  environment: { max: 50 },
  status: { enum: allowedStatuses },
  endpoint: { max: 2048, nullable: true },
  description: { max: 2000, nullable: true }
};

const allowedFields = Object.keys(fieldRules);

function parseResourceId(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    return null;
  }

  try {
    const id = BigInt(value);
    const max = 9223372036854775807n;

    return id <= max ? value : null;
  } catch {
    return null;
  }
}

function validateBody(body, partial = false) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    return {
      error: 'Request body must be a JSON object'
    };
  }

  const fields = Object.keys(body);

  if (
    fields.length === 0 ||
    fields.some(field => !allowedFields.includes(field))
  ) {
    return {
      error: 'Invalid or missing resource fields'
    };
  }

  if (
    !partial &&
    (!Object.hasOwn(body, 'name') ||
     !Object.hasOwn(body, 'resource_type'))
  ) {
    return {
      error: 'Name and resource type are required'
    };
  }

  const values = {};

  for (const field of fields) {
    const value = body[field];
    const rule = fieldRules[field];

    if (rule.enum) {
      if (!rule.enum.includes(value)) {
        return { error: `Invalid ${field}` };
      }

      values[field] = value;
      continue;
    }

    if (value === null && rule.nullable) {
      values[field] = null;
      continue;
    }

    if (typeof value !== 'string') {
      return { error: `Invalid ${field}: expected a string` };
    }

    const normalized = value.trim();

    if (rule.required && !normalized) {
      return { error: `${field} cannot be empty` };
    }

    if (normalized.length > rule.max) {
      return {
        error: `${field} exceeds the ${rule.max} character limit`
      };
    }

    if (!normalized && rule.nullable) {
      values[field] = null;
    } else {
      values[field] = normalized;
    }
  }

  return { values };
}

// GET all resources
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM resources
      ORDER BY created_at DESC
    `);

    res.json({
      status: 'ok',
      count: result.rowCount,
      resources: result.rows
    });
  } catch (error) {
    next(error);
  }
});

// GET resource by ID
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseResourceId(req.params.id);

    if (!id) {
      return res.status(400).json({
        error: 'Invalid resource ID'
      });
    }

    const result = await pool.query(
      'SELECT * FROM resources WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: 'Resource not found'
      });
    }

    res.json({
      status: 'ok',
      resource: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// CREATE resource
router.post('/', async (req, res, next) => {
  try {
    const validation = validateBody(req.body);

    if (validation.error) {
      return res.status(400).json({
        error: validation.error
      });
    }

    const data = validation.values;

    const result = await pool.query(
      `INSERT INTO resources (
        name,
        resource_type,
        provider,
        region,
        environment,
        status,
        endpoint,
        description
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING *`,
      [
        data.name,
        data.resource_type,
        data.provider ?? null,
        data.region ?? null,
        data.environment ?? 'development',
        data.status ?? 'unknown',
        data.endpoint ?? null,
        data.description ?? null
      ]
    );

    res.status(201).json({
      status: 'ok',
      resource: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// UPDATE resource
router.patch('/:id', async (req, res, next) => {
  try {
    const id = parseResourceId(req.params.id);

    if (!id) {
      return res.status(400).json({
        error: 'Invalid resource ID'
      });
    }

    const validation = validateBody(req.body, true);

    if (validation.error) {
      return res.status(400).json({
        error: validation.error
      });
    }

    const data = validation.values;
    const fields = Object.keys(data);

    const values = fields.map(field => data[field]);

    const assignments = fields.map(
      (field, index) => `"${field}" = $${index + 1}`
    );

    values.push(id);

    const result = await pool.query(
      `UPDATE resources
       SET ${assignments.join(', ')},
           updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: 'Resource not found'
      });
    }

    res.json({
      status: 'ok',
      resource: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// DELETE resource
router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseResourceId(req.params.id);

    if (!id) {
      return res.status(400).json({
        error: 'Invalid resource ID'
      });
    }

    const result = await pool.query(
      'DELETE FROM resources WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: 'Resource not found'
      });
    }

    res.json({
      status: 'ok',
      message: 'Resource deleted',
      id: result.rows[0].id
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
