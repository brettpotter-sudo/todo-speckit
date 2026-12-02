<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { emailRules } from "../config/validation.js";
import authServices from "../services/authServices.js";
import userServices from "../services/userServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const saving = ref(false);
const editOpen = ref(false);
const errorMessage = ref("");
const form = ref(null);

const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");

const required = (label) => (value) => !!value?.trim() || `${label} is required.`;

const passwordRules = [
  (value) => !value || value.length >= 8 || "Password must be at least 8 characters.",
];

const confirmPasswordRules = [
  (value) => (value || "") === (password.value || "") || "Passwords do not match.",
];

function refreshUser() {
  user.value = Utils.getStore("user");
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshUser);
});

const displayName = () => [user.value?.fName, user.value?.lName].filter(Boolean).join(" ");

function applyProfile(profile) {
  fName.value = profile?.fName || "";
  lName.value = profile?.lName || "";
  email.value = profile?.email || "";
  username.value = profile?.username || "";
}

async function openEdit() {
  password.value = "";
  confirmPassword.value = "";
  errorMessage.value = "";
  applyProfile(user.value);
  editOpen.value = true;

  if (!user.value?.userId) {
    return;
  }

  try {
    const response = await userServices.getUser(user.value.userId);
    applyProfile(response.data);
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not load profile.";
  }
}

function cancelEdit() {
  editOpen.value = false;
  errorMessage.value = "";
}

async function saveProfile() {
  errorMessage.value = "";
  const result = await form.value?.validate();
  if (!result?.valid) {
    return;
  }

  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };

  if (password.value) {
    payload.password = password.value;
  }

  saving.value = true;
  try {
    const response = await userServices.updateUser(user.value.userId, payload);
    const stored = Utils.getStore("user") || {};
    Utils.setStore("user", {
      ...stored,
      userId: response.data.id,
      fName: response.data.fName,
      lName: response.data.lName,
      email: response.data.email,
      username: response.data.username,
      role: response.data.role,
    });
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    editOpen.value = false;
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not update profile.";
  } finally {
    saving.value = false;
  }
}

async function logOut() {
  try {
    await authServices.logoutUser();
  } catch {
    // Session is cleared locally even when the token is already invalid.
  } finally {
    Utils.removeItem("user");
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar color="surface" elevation="1">
    <v-app-bar-title>Todo</v-app-bar-title>
    <v-spacer />
    <v-menu>
      <template #activator="{ props }">
        <v-btn icon v-bind="props" aria-label="User account">
          <v-icon icon="mdi-account-circle" />
        </v-btn>
      </template>
      <v-list>
        <v-list-item>
          <v-list-item-title>{{ displayName() }}</v-list-item-title>
          <v-list-item-subtitle>{{ user?.username }}</v-list-item-subtitle>
          <v-list-item-subtitle>{{ user?.email }}</v-list-item-subtitle>
        </v-list-item>
        <v-list-item>
          <v-btn color="primary" variant="elevated" class="oc-cta" @click="openEdit">
            Edit Profile
          </v-btn>
        </v-list-item>
        <v-list-item title="Log out" @click="logOut" />
      </v-list>
    </v-menu>
  </v-app-bar>

  <v-dialog v-model="editOpen" max-width="480">
    <v-card rounded="lg">
      <v-card-item>
        <v-card-title>Edit Profile</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="errorMessage" type="error" density="compact" class="mb-4">
          {{ errorMessage }}
        </v-alert>
        <v-form ref="form" @submit.prevent="saveProfile">
          <v-text-field v-model="fName" label="First name" name="fName" :rules="[required('First name')]" />
          <v-text-field v-model="lName" label="Last name" name="lName" :rules="[required('Last name')]" />
          <v-text-field v-model="email" label="Email" name="email" :rules="emailRules" />
          <v-text-field v-model="username" label="Username" name="username" :rules="[required('Username')]" />
          <v-text-field
            v-model="password"
            label="New password"
            name="password"
            type="password"
            :rules="passwordRules"
          />
          <v-text-field
            v-model="confirmPassword"
            label="Confirm password"
            name="confirmPassword"
            type="password"
            :rules="confirmPasswordRules"
          />
          <div class="d-flex justify-end ga-2">
            <v-btn color="secondary" variant="text" @click="cancelEdit">Cancel</v-btn>
            <v-btn type="submit" color="primary" variant="elevated" class="oc-cta" :loading="saving">
              Save
            </v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>
