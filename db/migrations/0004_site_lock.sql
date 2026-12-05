-- Læsing á meðan vefurinn er í smíðum. Gestir sjá aðeins síðuna „Í smíðum“;
-- þau sem eru skráð inn í stjórnborðið sjá allan vefinn. Breytt á /admin/settings.
INSERT INTO settings (key, value) VALUES ('site_locked', '1');
