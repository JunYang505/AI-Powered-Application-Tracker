const pool = require("../config/db");

// Create a new user
async function creatUser ( username , password , role){
    const result = await pool.query(`
    INSERT INTO login (username , password_hash , role)
    VALUES ($1 , $2 , $3)
    RETURNING *
    ` , [username , password , role]);

    return result.rows[0];
};
// Delete a user by username
async function deleteUser ( username ){
    const result = await pool.query(`
    DELETE FROM login
    WHERE username = $1
    RETURNING username
    ` , [username]);
    return result.rows[0];
};
// Update password by username
async function updateUser ( username , password ){
    const result = await pool.query(`
    UPDATE login
    SET password_hash = $1
    WHERE username = $2
    RETURNING *
    ` , [password , username]);
    

    return result.rows[0];
};
// Find a user by username
async function findUser ( username ){
    const result = await pool.query(`
    SELECT id, username, password_hash, role
    FROM login
    Where username = $1
    ` , [username]);

    return result.rows[0];
};

module.exports = {
    creatUser,
    deleteUser,
    updateUser,
    findUser,
};