CREATE TABLE applications(
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    company TEXT NOT NULL 
    CHECK (char_length(trim(company)) > 0  AND char_length(trim(company)) <=100),

    position TEXT NOT NULL 
    CHECK (char_length(trim(position)) > 0  AND char_length(trim(position)) <=100),

    applied_date DATE NOT NULL,
    LINK TEXT DEFAULT NULL,
    status TEXT NOT NULL DEFAULT 'Applied'
    CHECK (status IN ('Offer' , 'Interviewing' , 'Applied' , 'Rejected')),


    user_id INTEGER NOT NULL
    REFERENCES login(id) ON DELETE CASCADE
);


