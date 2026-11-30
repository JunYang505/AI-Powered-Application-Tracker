CREATE TABLE login (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    username TEXT NOT NULL UNIQUE
    CHECK (char_length(trim(username)) > 0  AND char_length(trim(username)) <= 50),

    password_hash TEXT NOT NULL
    CHECK (char_length(trim(password_hash)) > 0),

    role TEXT NOT NULL DEFAULT 'user'
    CHECK (role IN ('user' , 'admin'))

);