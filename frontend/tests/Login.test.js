/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Login from "../src/views/Login.vue";
import authServices from "../src/services/authServices.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
  },
}));

async function mountLogin() {
  const router = await createTestRouter("/login");
  return mountWithPlugins(Login, { router });
}

async function setField(wrapper, label, value) {
  const field = wrapper
    .findAllComponents({ name: "VTextField" })
    .find((component) => component.props("label") === label);
  await field.find("input").setValue(value);
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    localStorage.clear();
    authServices.loginUser.mockReset();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with invalid password", async () => {
      authServices.loginUser.mockRejectedValue({
        response: { status: 401, data: { message: "Invalid username or password." } },
      });

      const { wrapper, router } = await mountLogin();
      await setField(wrapper, "Username", "jdoe");
      await setField(wrapper, "Password", "wrong-password");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.loginUser).toHaveBeenCalledOnce();
      expect(wrapper.find(".v-alert").exists()).toBe(true);
      expect(wrapper.find(".v-alert").text()).toContain("Invalid username or password.");
      expect(router.currentRoute.value.name).toBe("login");
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountLogin();
      await setField(wrapper, "Password", "password123");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Username is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountLogin();
      await setField(wrapper, "Username", "jdoe");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Password is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });
  });
});
