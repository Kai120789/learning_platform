CREATE DATABASE user_db;
CREATE USER user_db_user WITH PASSWORD 'user_db_password';
GRANT ALL PRIVILEGES ON DATABASE user_db TO user_db_user;

\c user_db
GRANT ALL ON SCHEMA public TO user_db_user;


CREATE DATABASE group_db;
CREATE USER group_db_user WITH PASSWORD 'group_db_password';
GRANT ALL PRIVILEGES ON DATABASE group_db TO group_db_user;

\c group_db
GRANT ALL ON SCHEMA public TO group_db_user;


CREATE DATABASE lesson_db;
CREATE USER lesson_db_user WITH PASSWORD 'lesson_db_password';
GRANT ALL PRIVILEGES ON DATABASE lesson_db TO lesson_db_user;

\c lesson_db
GRANT ALL ON SCHEMA public TO lesson_db_user;


CREATE DATABASE subject_db;
CREATE USER subject_db_user WITH PASSWORD 'subject_db_password';
GRANT ALL PRIVILEGES ON DATABASE subject_db TO subject_db_user;

\c subject_db
GRANT ALL ON SCHEMA public TO subject_db_user;


CREATE DATABASE material_db;
CREATE USER material_db_user WITH PASSWORD 'material_db_password';
GRANT ALL PRIVILEGES ON DATABASE material_db TO material_db_user;

\c material_db
GRANT ALL ON SCHEMA public TO material_db_user;


CREATE DATABASE tutor_db;
CREATE USER tutor_db_user WITH PASSWORD 'tutor_db_password';
GRANT ALL PRIVILEGES ON DATABASE tutor_db TO tutor_db_user;

\c tutor_db
GRANT ALL ON SCHEMA public TO tutor_db_user;


CREATE DATABASE board_db;
CREATE USER board_db_user WITH PASSWORD 'board_db_password';
GRANT ALL PRIVILEGES ON DATABASE board_db TO board_db_user;

\c board_db
GRANT ALL ON SCHEMA public TO board_db_user;


CREATE DATABASE practice_db;
CREATE USER practice_db_user WITH PASSWORD 'practice_db_password';
GRANT ALL PRIVILEGES ON DATABASE practice_db TO practice_db_user;


\c practice_db
GRANT ALL ON SCHEMA public TO practice_db_user;

-- service not used now
-- CREATE DATABASE schedule_db;
-- CREATE USER schedule_db_user WITH PASSWORD 'schedule_db_password';
-- GRANT ALL PRIVILEGES ON DATABASE schedule_db TO schedule_db_user;
--
-- \c schedule_db
-- GRANT ALL ON SCHEMA public TO schedule_db_user;