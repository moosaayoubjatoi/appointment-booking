package com.moosajatoi.booking;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;

/** Calls the real HTTP endpoints (without a browser) to check security rules and the JSON answers. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestClockConfig.class)
class ApiSecurityTest {

    @Autowired MockMvc mvc;
    @Autowired TestData data;

    @BeforeEach
    void reset() {
        data.reset();
    }

    private String token(String email, String password) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.read(body, "$.token");
    }

    @Test
    void servicesAndSlotsArePublic() throws Exception {
        mvc.perform(get("/api/services")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(4)));
        mvc.perform(get("/api/slots").param("serviceId", "1").param("date", "2026-12-21"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value("09:00:00"))
                .andExpect(jsonPath("$.close").value("18:00:00"))
                .andExpect(jsonPath("$.busy", hasSize(0)))
                .andExpect(jsonPath("$.starts[0]").value("2026-12-21T09:00:00"));
    }

    @Test
    void bookingNeedsALogin() throws Exception {
        mvc.perform(post("/api/bookings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"serviceId\":1,\"start\":\"2026-12-21T10:00:00\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordGives401() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"anna@quickcut.test\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customersCannotOpenAdminPagesButTheAdminCan() throws Exception {
        mvc.perform(get("/api/admin/bookings").param("date", "2026-12-21")
                        .header("Authorization", token("anna@quickcut.test", "anna12345")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/bookings").param("date", "2026-12-21")
                        .header("Authorization", token("owner@quickcut.test", "owner12345")))
                .andExpect(status().isOk());
    }

    @Test
    void registerBookAndSeeOwnBooking() throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"new@test.local\",\"password\":\"secret123\",\"fullName\":\"New Customer\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
                .andReturn().getResponse().getContentAsString();
        String auth = "Bearer " + JsonPath.read(body, "$.token");

        mvc.perform(post("/api/bookings").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"serviceId\":1,\"start\":\"2026-12-21T10:00:00\"}"))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/bookings").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"serviceId\":2,\"start\":\"2026-12-21T10:15:00\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").exists());
        mvc.perform(get("/api/slots").param("serviceId", "1").param("date", "2026-12-21"))
                .andExpect(jsonPath("$.busy[0].start").value("2026-12-21T10:00:00"))
                .andExpect(jsonPath("$.busy[0].end").value("2026-12-21T10:30:00"))
                .andExpect(jsonPath("$.busy[0].customerName").doesNotExist());
        mvc.perform(get("/api/bookings/mine").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].serviceName").value("Haircut"));
    }

    @Test
    void invalidRegistrationListsTheWrongFields() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\",\"password\":\"123\",\"fullName\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("email")));
    }
}
