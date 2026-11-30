\set ON_ERROR_STOP on   
BEGIN;                  


DO $$
DECLARE
    result TEXT;
BEGIN
    INSERT INTO applications (company, position, applied_date)
    VALUES ('Test', 'Intern', '2026-11-20')
    RETURNING status INTO result;

    ASSERT result = 'Applied', 'FAIL';
    RAISE NOTICE 'PASS';
END $$;


DO $$
BEGIN
    INSERT INTO applications (company, position, applied_date)
    VALUES ('Test', '   ', '2026-11-20');

    RAISE EXCEPTION 'FAIL';
EXCEPTION
    WHEN check_violation THEN
        RAISE NOTICE 'PASS';
END $$;

ROLLBACK;               