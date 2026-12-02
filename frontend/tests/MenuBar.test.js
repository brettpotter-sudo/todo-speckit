/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { defineComponent } from "vue";
import { flushPromises } from "@vue/test-utils";
import MenuBar from "../src/components/MenuBar.vue";
import authServices from "../src/services/authServices.js";
import userServices from "../src/services/userServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    logoutUser: vi.fn(),
  },
}));

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

const sessionUser = {
  userId: 1,
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  role: "worker",
  token: "valid-token",
};

const profile = {
  id: 1,
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  role: "worker",
};

const Host = defineComponent({
  components: { MenuBar },
  template: "<v-app><MenuBar /></v-app>",
});

async function mountMenu() {
  Utils.setStore("user", sessionUser);
  const mounted = await mountWithPlugins(Host, { attachTo: document.body });
  await flushPromises();
  return mounted;
}

function clickButton(label) {
  const button = [...document.querySelectorAll("button")].find((element) => element.textContent.trim() === label);
  if (!button) {
    throw new Error(`Button not found: ${label}`);
  }
  button.click();
}

async function openMenu(wrapper) {
  await wrapper.get('[aria-label="User account"]').trigger("click");
  await flushPromises();
}

async function setField(name, value) {
  const input = document.querySelector(`input[name="${name}"]`);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

describe("Feature 4 — User Profile Management", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    localStorage.clear();
    authServices.logoutUser.mockReset();
    userServices.getUser.mockReset();
    userServices.updateUser.mockReset();
    authServices.logoutUser.mockResolvedValue({ data: { message: "Signed out." } });
    userServices.getUser.mockResolvedValue({ data: profile });
  });

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);

      expect(document.body.textContent).toContain("Jane Doe");
      expect(document.body.textContent).toContain("jdoe");
      expect(document.body.textContent).toContain("jdoe@example.com");
      expect(document.body.textContent).toContain("Edit Profile");
      expect(document.body.textContent).toContain("Log out");
      wrapper.unmount();
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);
      clickButton("Edit Profile");
      await flushPromises();

      expect(document.querySelector('input[name="fName"]').value).toBe("Jane");
      expect(document.querySelector('input[name="lName"]').value).toBe("Doe");
      expect(document.querySelector('input[name="email"]').value).toBe("jdoe@example.com");
      expect(document.querySelector('input[name="username"]').value).toBe("jdoe");
      expect(document.querySelector('input[name="password"]').value).toBe("");
      wrapper.unmount();
    });

    it("User cancels the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);
      clickButton("Edit Profile");
      await flushPromises();
      await setField("fName", "Janet");
      clickButton("Cancel");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user").fName).toBe("Jane");
      expect(document.querySelector(".v-overlay--active")).toBeNull();
      wrapper.unmount();
    });

    it("User saves profile changes", async () => {
      userServices.updateUser.mockResolvedValue({
        data: { ...profile, fName: "Janet", lName: "Smith" },
      });

      const { wrapper } = await mountMenu();
      await openMenu(wrapper);
      clickButton("Edit Profile");
      await flushPromises();
      await setField("fName", "Janet");
      await setField("lName", "Smith");
      clickButton("Save");
      await flushPromises();

      expect(userServices.updateUser).toHaveBeenCalledWith(1, {
        fName: "Janet",
        lName: "Smith",
        email: "jdoe@example.com",
        username: "jdoe",
      });
      expect(Utils.getStore("user")).toMatchObject({
        userId: 1,
        fName: "Janet",
        lName: "Smith",
        token: "valid-token",
      });
      expect(document.querySelector(".v-overlay--active")).toBeNull();

      await openMenu(wrapper);
      expect(document.body.textContent).toContain("Janet Smith");
      wrapper.unmount();
    });

    it("User saves profile with invalid email format", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);
      clickButton("Edit Profile");
      await flushPromises();
      await setField("email", "notanemail");
      clickButton("Save");
      await flushPromises();

      expect(document.body.textContent).toContain("Enter a valid email address.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("User saves profile with mismatched passwords", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);
      clickButton("Edit Profile");
      await flushPromises();
      await setField("password", "password123");
      await setField("confirmPassword", "different1");
      clickButton("Save");
      await flushPromises();

      expect(document.body.textContent).toContain("Passwords do not match.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("User saves profile with a password that is too short", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);
      clickButton("Edit Profile");
      await flushPromises();
      await setField("password", "short");
      await setField("confirmPassword", "short");
      clickButton("Save");
      await flushPromises();

      expect(document.body.textContent).toContain("Password must be at least 8 characters.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({
        response: { status: 400, data: { message: "Username is already taken." } },
      });

      const { wrapper } = await mountMenu();
      await openMenu(wrapper);
      clickButton("Edit Profile");
      await flushPromises();
      clickButton("Save");
      await flushPromises();

      expect(document.querySelector(".v-alert").textContent).toContain("Username is already taken.");
      expect(document.querySelector('input[name="fName"]')).not.toBeNull();
      wrapper.unmount();
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      const { wrapper, router } = await mountMenu();
      const push = vi.spyOn(router, "push");
      await openMenu(wrapper);
      const logout = [...document.querySelectorAll(".v-list-item")].find((element) =>
        element.textContent.includes("Log out")
      );
      logout.click();
      await flushPromises();

      expect(authServices.logoutUser).toHaveBeenCalledOnce();
      expect(push).toHaveBeenCalledWith({ name: "login" });
      await push.mock.results[0].value;
      expect(Utils.getStore("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
      wrapper.unmount();
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      const { wrapper } = await mountMenu();

      expect(wrapper.get(".v-app-bar").text()).not.toContain("Sign out");
      wrapper.unmount();
    });
  });
});
