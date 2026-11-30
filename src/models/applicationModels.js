const pool = require("../config/db");

//FindAll
async function findAll(user_id) {
    const result = await pool.query(`
        SELECT id, company, position, TO_CHAR(applied_date, 'YYYY-MM-DD') AS "appliedDate", link, status
        FROM applications
        WHERE user_id = $1
        ORDER BY applied_date DESC, id DESC;
       
        `, [user_id]);

    return result.rows;
};
//Create
async function create({ company , position , appliedDate , link , status = "Applied" , user_id }) {
    const result = await pool.query(`
        INSERT INTO applications (company, position, applied_date, link, status , user_id)
        VALUES ($1,$2,$3,$4,$5,$6)
        RETURNING id, company, position, TO_CHAR(applied_date, 'YYYY-MM-DD') AS "appliedDate", link, status
        `,[company , position , appliedDate , link , status , user_id]);

    return result.rows[0];
};
//UpDateStatus
async function updateStatus(id, status1 , user_id) {
    const result = await pool.query(`
        UPDATE applications
        SET status = $1
        WHERE id = $2 AND user_id = $3
        RETURNING id, company, position, TO_CHAR(applied_date, 'YYYY-MM-DD') AS "appliedDate", link, status
        `,[status1, id , user_id]);

    return result.rows[0];
};
//Remove
async function remove(id , user_id) {
    const result = await pool.query(`
        DELETE FROM applications
        WHERE id = $1 AND user_id = $2
        RETURNING id
        `,[id , user_id]);
    return result.rows[0];
};
//StatisticStatus
async function status_statistic( user_id ) {
    const result = await pool.query(`
        SELECT status, COUNT(*)::INT AS count
        FROM applications
        WHERE user_id = $1
        GROUP BY status
        ` , [user_id]);

    return result.rows;
};
//StatisticCompany
async function company_statistic(user_id) {
    const result = await pool.query(`
        SELECT company, COUNT(*)::INT AS count
        FROM applications
        WHERE user_id = $1
        GROUP BY company
        ` , [user_id]);

    return result.rows;
};

module.exports = {
    findAll,
    create,
    updateStatus,
    remove,
    status_statistic,
    company_statistic,
};