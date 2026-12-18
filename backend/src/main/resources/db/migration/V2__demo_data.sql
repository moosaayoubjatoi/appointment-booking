-- Starting data for the demo business (a barbershop). The admin can change all of it in the app.

INSERT INTO services (name, duration_minutes, price, active) VALUES
    ('Haircut',          30, 25.00, TRUE),
    ('Beard trim',       15, 12.00, TRUE),
    ('Haircut + beard',  45, 33.00, TRUE),
    ('Kids haircut',     30, 18.00, TRUE);

-- Monday to Friday 09:00-18:00, Saturday 10:00-14:00, Sunday closed.
INSERT INTO opening_hours (day_of_week, open_time, close_time) VALUES
    (1, '09:00:00', '18:00:00'),
    (2, '09:00:00', '18:00:00'),
    (3, '09:00:00', '18:00:00'),
    (4, '09:00:00', '18:00:00'),
    (5, '09:00:00', '18:00:00'),
    (6, '10:00:00', '14:00:00');
