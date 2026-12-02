<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";

const lists = ref([]);
const loading = ref(true);
const saving = ref(false);
const errorMessage = ref("");

const createOpen = ref(false);
const createName = ref("");
const createForm = ref(null);

const editOpen = ref(false);
const editName = ref("");
const editId = ref(null);
const editForm = ref(null);

const deleteOpen = ref(false);
const deleteTarget = ref(null);

const nameRules = [(value) => !!value?.trim() || "List name is required."];

async function loadLists() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const response = await listServices.getLists();
    lists.value = response.data;
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not load lists.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  createName.value = "";
  errorMessage.value = "";
  createOpen.value = true;
}

async function createList() {
  errorMessage.value = "";
  const result = await createForm.value?.validate();
  if (!result?.valid) {
    return;
  }

  saving.value = true;
  try {
    await listServices.createList({ name: createName.value.trim() });
    createOpen.value = false;
    await loadLists();
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not create list.";
  } finally {
    saving.value = false;
  }
}

function openEdit(list) {
  editId.value = list.id;
  editName.value = list.name;
  errorMessage.value = "";
  editOpen.value = true;
}

async function saveEdit() {
  errorMessage.value = "";
  const result = await editForm.value?.validate();
  if (!result?.valid) {
    return;
  }

  saving.value = true;
  try {
    await listServices.updateList(editId.value, { name: editName.value.trim() });
    editOpen.value = false;
    await loadLists();
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not rename list.";
  } finally {
    saving.value = false;
  }
}

function openDelete(list) {
  deleteTarget.value = list;
  errorMessage.value = "";
  deleteOpen.value = true;
}

async function confirmDelete() {
  saving.value = true;
  errorMessage.value = "";
  try {
    await listServices.deleteList(deleteTarget.value.id);
    deleteOpen.value = false;
    await loadLists();
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not delete list.";
  } finally {
    saving.value = false;
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container>
    <v-row justify="center">
      <v-col cols="12" md="8">
        <v-card rounded="lg" elevation="2">
          <v-card-item>
            <v-card-title>My Lists</v-card-title>
            <template #append>
              <v-btn color="primary" variant="elevated" class="oc-cta" @click="openCreate">
                + New List
              </v-btn>
            </template>
          </v-card-item>
          <v-card-text>
            <v-alert
              v-if="errorMessage && !createOpen && !editOpen && !deleteOpen"
              type="error"
              density="compact"
              class="mb-4"
            >
              {{ errorMessage }}
            </v-alert>
            <v-progress-linear v-if="loading" indeterminate color="primary" />
            <p v-else-if="lists.length === 0">No lists yet. Create your first list.</p>
            <v-list v-else>
              <v-list-item v-for="list in lists" :key="list.id" :title="list.name">
                <template #append>
                  <v-btn icon size="small" aria-label="Edit list" @click="openEdit(list)">
                    <v-icon icon="mdi-pencil" />
                  </v-btn>
                  <v-btn icon size="small" aria-label="Delete list" @click="openDelete(list)">
                    <v-icon icon="mdi-delete" />
                  </v-btn>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>

  <v-dialog v-model="createOpen" max-width="480">
    <v-card rounded="lg">
      <v-card-item>
        <v-card-title>New list</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="errorMessage" type="error" density="compact" class="mb-4">
          {{ errorMessage }}
        </v-alert>
        <v-form ref="createForm" @submit.prevent="createList">
          <v-text-field
            v-model="createName"
            label="List name"
            name="name"
            :rules="nameRules"
          />
          <div class="d-flex justify-end ga-2">
            <v-btn color="secondary" variant="text" @click="createOpen = false">Cancel</v-btn>
            <v-btn
              type="submit"
              color="primary"
              variant="elevated"
              class="oc-cta"
              :loading="saving"
            >
              Create
            </v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>

  <v-dialog v-model="editOpen" max-width="480">
    <v-card rounded="lg">
      <v-card-item>
        <v-card-title>Rename list</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="errorMessage" type="error" density="compact" class="mb-4">
          {{ errorMessage }}
        </v-alert>
        <v-form ref="editForm" @submit.prevent="saveEdit">
          <v-text-field
            v-model="editName"
            label="List name"
            name="name"
            :rules="nameRules"
          />
          <div class="d-flex justify-end ga-2">
            <v-btn color="secondary" variant="text" @click="editOpen = false">Cancel</v-btn>
            <v-btn
              type="submit"
              color="primary"
              variant="elevated"
              class="oc-cta"
              :loading="saving"
            >
              Save
            </v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>

  <v-dialog v-model="deleteOpen" max-width="420">
    <v-card rounded="lg">
      <v-card-item>
        <v-card-title>Delete list</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="errorMessage" type="error" density="compact" class="mb-4">
          {{ errorMessage }}
        </v-alert>
        Delete {{ deleteTarget?.name }}?
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="deleteOpen = false">Cancel</v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="saving"
          @click="confirmDelete"
        >
          Delete
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
