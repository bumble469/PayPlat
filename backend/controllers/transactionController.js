import pool from "../config/db.js";

export const deposit = async (req, res) => {
  const { amount, reference_id } = req.body;
  if (!amount || amount <= 0 || !reference_id) {
    return res.status(400).json({ message: "Invalid deposit" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const accRes = await client.query(
      `SELECT id, balance FROM accounts WHERE user_id = $1 FOR UPDATE`,
      [req.user.id]
    );

    if (accRes.rowCount === 0) {
      throw new Error("Account not found");
    }

    const { id: accId } = accRes.rows[0];

    const txRes = await client.query(
      `
        INSERT INTO transactions (from_acc_id, to_acc_id, amount, type, status, reference_id, created_at)
        VALUES (NULL, $1, $2, 1, 1, $3, NOW())
        ON CONFLICT (reference_id) DO NOTHING
        RETURNING id;
      `,
      [accId, amount, reference_id]
    );

    if (txRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Already processed" });
    }

    await client.query(
      `UPDATE accounts SET balance = balance + $1 WHERE id = $2`,
      [amount, accId]
    );

    await client.query(
      `UPDATE transactions SET status = 2 WHERE id = $1`,
      [txRes.rows[0].id]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      message: "Deposit successful"
    });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("deposit error:", err);
    return res.status(500).json({ message: "Deposit failed" });
  } finally {
    client.release();
  }
};

export const transfer = async (req, res) => {
  const { to_acc_no, amount, reference_id } = req.body;

  if (!to_acc_no || !reference_id || !amount || amount <= 0) {
    return res.status(400).json({ message: "Invalid transfer request" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const fromRes = await client.query(
      `SELECT id, balance FROM accounts WHERE user_id = $1 FOR UPDATE`,
      [req.user.id]
    );

    if (fromRes.rowCount === 0) {
      throw new Error("Sender account not found");
    }

    const fromAcc = fromRes.rows[0];

    const toRes = await client.query(
      `SELECT id FROM accounts WHERE acc_no = $1 FOR UPDATE`,
      [to_acc_no]
    );

    if (toRes.rowCount === 0) {
      throw new Error("Recipient account not found");
    }

    const to_acc_id = toRes.rows[0].id;

    if (fromAcc.id === to_acc_id) {
      throw new Error("Cannot transfer to same account");
    }

    if (fromAcc.balance < amount) {
      throw new Error("Insufficient balance");
    }

    const txRes = await client.query(
      `
      INSERT INTO transactions
        (from_acc_id, to_acc_id, amount, type, status, reference_id, created_at)
      VALUES
        ($1, $2, $3, 3, 1, $4, NOW())
      ON CONFLICT (reference_id) DO NOTHING
      RETURNING id;
      `,
      [fromAcc.id, to_acc_id, amount, reference_id]
    );

    if (txRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Already processed" });
    }

    await client.query(
      `UPDATE accounts SET balance = balance - $1 WHERE id = $2`,
      [amount, fromAcc.id]
    );

    await client.query(
      `UPDATE accounts SET balance = balance + $1 WHERE id = $2`,
      [amount, to_acc_id]
    );

    await client.query(
      `UPDATE transactions SET status = 2 WHERE id = $1`,
      [txRes.rows[0].id]
    );

    await client.query("COMMIT");

    return res.status(200).json({ message: "Transfer successful" });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("transfer error:", err);
    return res.status(400).json({ message: err.message });
  } finally {
    client.release();
  }
};

export const getAccountDetails = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `
      SELECT
        id,
        balance,
        currency,
        status,
        created_at,
        updated_at
      FROM accounts
      WHERE user_id = $1
      `,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Account not found" });
    }

    return res.status(200).json({
      account: rows[0]
    });

  } catch (err) {
    console.error("getAccountDetails error:", err);
    return res.status(500).json({ message: "Failed to fetch account details" });
  }
};

export const getMyTransactions = async (req, res) => {
  const { limit = 20, offset = 0 } = req.query;

  try {
    const accRes = await pool.query(
      `SELECT id FROM accounts WHERE user_id = $1`,
      [req.user.id]
    );

    if (accRes.rowCount === 0) {
      return res.status(404).json({ message: "Account not found" });
    }

    const accountId = accRes.rows[0].id;

    const { rows } = await pool.query(
      `
      SELECT
        t.id,
        t.amount,
        t.type,
        t.status,
        t.reference_id,
        t.created_at,
        t.from_acc_id,
        t.to_acc_id,

        CASE
          WHEN t.to_acc_id = $1 THEN 'credit'
          ELSE 'debit'
        END AS direction,

        CASE
          WHEN t.type = 3 AND t.from_acc_id = $1 THEN tu.name
          WHEN t.type = 3 AND t.to_acc_id = $1 THEN fu.name
          ELSE NULL
        END AS counterparty_name

      FROM transactions t

      LEFT JOIN accounts fa ON fa.id = t.from_acc_id
      LEFT JOIN users fu ON fu.id = fa.user_id

      LEFT JOIN accounts ta ON ta.id = t.to_acc_id
      LEFT JOIN users tu ON tu.id = ta.user_id

      WHERE t.from_acc_id = $1
         OR t.to_acc_id = $1

      ORDER BY t.created_at DESC
      LIMIT $2 OFFSET $3
      `,
      [accountId, limit, offset]
    );

    return res.status(200).json({ transactions: rows });

  } catch (err) {
    console.error("getMyTransactions error:", err);
    return res.status(500).json({ message: "Failed to fetch transactions" });
  }
};


