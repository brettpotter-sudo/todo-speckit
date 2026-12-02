/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import listServices from "../src/services/listServices.js";
import todoServices from "../src/services/todoServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
  },
}));

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

const groceries = { id: 1, name: "Groceries", userId: 1 };

async function mountDashboard() {
  const mounted = await mountWithPlugins(Dashboard, { attachTo: document.body });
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

async function setListName(value) {
  const input = document.querySelector('input[name="name"]');
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

beforeEach(() => {
  document.body.innerHTML = "";
  listServices.getLists.mockReset();
  listServices.createList.mockReset();
  listServices.updateList.mockReset();
  listServices.deleteList.mockReset();
  listServices.getLists.mockResolvedValue({ data: [] });
  todoServices.getTodos.mockReset();
  todoServices.createTodo.mockReset();
  todoServices.updateTodo.mockReset();
  todoServices.deleteTodo.mockReset();
  todoServices.getTodos.mockResolvedValue({ data: [] });
});

describe("Feature 2 — Todo List Management", () => {
  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      listServices.createList.mockResolvedValue({ data: groceries });
      listServices.getLists
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [groceries] });

      const { wrapper } = await mountDashboard();
      clickButton("+ New List");
      await flushPromises();
      await setListName("Groceries");
      clickButton("Create");
      await flushPromises();

      expect(listServices.createList).toHaveBeenCalledWith({ name: "Groceries" });
      expect(wrapper.find(".v-list-item").text()).toContain("Groceries");
      expect(document.querySelector(".v-overlay--active")).toBeNull();
      wrapper.unmount();
    });

    it("User creates a list with an empty name", async () => {
      const { wrapper } = await mountDashboard();
      clickButton("+ New List");
      await flushPromises();
      await setListName("   ");
      clickButton("Create");
      await flushPromises();

      expect(document.body.textContent).toContain("List name is required.");
      expect(listServices.createList).not.toHaveBeenCalled();
      wrapper.unmount();
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      listServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });

      const { wrapper } = await mountDashboard();

      expect(wrapper.text()).toContain("Personal");
      expect(wrapper.text()).toContain("Work");
      expect(wrapper.findAll('[aria-label="Edit list"]')).toHaveLength(2);
      expect(wrapper.findAll('[aria-label="Delete list"]')).toHaveLength(2);
      wrapper.unmount();
    });

    it("User has no lists", async () => {
      const { wrapper } = await mountDashboard();

      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
      wrapper.unmount();
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });

      const { wrapper } = await mountDashboard();
      const row = wrapper.findAll(".v-list-item").find((item) => item.text().includes("Groceries"));

      expect(row.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(row.find('[aria-label="Delete list"]').exists()).toBe(true);
      wrapper.unmount();
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      listServices.getLists
        .mockResolvedValueOnce({ data: [groceries] })
        .mockResolvedValueOnce({ data: [{ ...groceries, name: "Shopping" }] });
      listServices.updateList.mockResolvedValue({ data: { ...groceries, name: "Shopping" } });

      const { wrapper } = await mountDashboard();
      await wrapper.get('[aria-label="Edit list"]').trigger("click");
      await flushPromises();
      await setListName("Shopping");
      clickButton("Save");
      await flushPromises();

      expect(listServices.updateList).toHaveBeenCalledWith(1, { name: "Shopping" });
      expect(wrapper.text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
      wrapper.unmount();
    });

    it("User deletes a list", async () => {
      listServices.getLists.mockResolvedValueOnce({ data: [groceries] }).mockResolvedValueOnce({ data: [] });
      listServices.deleteList.mockResolvedValue({ data: groceries });

      const { wrapper } = await mountDashboard();
      await wrapper.get('[aria-label="Delete list"]').trigger("click");
      await flushPromises();
      clickButton("Delete");
      await flushPromises();

      expect(listServices.deleteList).toHaveBeenCalledWith(1);
      expect(wrapper.text()).not.toContain("Groceries");
      wrapper.unmount();
    });
  });
});

const milk = { id: 10, listId: 1, title: "Buy milk", completed: false, userId: 1 };

async function setTodoTitle(value) {
  const input = document.querySelector('input[name="title"]');
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

async function openItems(name) {
  const button = document.querySelector(`[aria-label="View items for ${name}"]`);
  button.click();
  await flushPromises();
}

describe("Feature 3 — Todo List Item Management", () => {
  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [milk] });
      todoServices.createTodo.mockResolvedValue({ data: milk });

      const { wrapper } = await mountDashboard();
      await openItems("Groceries");
      clickButton("+ Add Item");
      await flushPromises();
      await setTodoTitle("Buy milk");
      clickButton("Add");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk" });
      expect(document.body.textContent).toContain("Buy milk");
      expect(document.querySelector(".v-overlay--active input[name='title']")).toBeNull();
      wrapper.unmount();
    });

    it("User adds a todo with an empty title", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });

      const { wrapper } = await mountDashboard();
      await openItems("Groceries");
      clickButton("+ Add Item");
      await flushPromises();
      await setTodoTitle("   ");
      clickButton("Add");
      await flushPromises();

      expect(document.body.textContent).toContain("Todo title is required.");
      expect(todoServices.createTodo).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it("Add item is only available inside the items dialog", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });

      const { wrapper } = await mountDashboard();

      expect(document.body.textContent).not.toContain("+ Add Item");
      wrapper.unmount();
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      listServices.getLists.mockResolvedValue({ data: [{ id: 2, name: "Personal", userId: 1 }] });
      todoServices.getTodos.mockResolvedValue({ data: [] });

      const { wrapper } = await mountDashboard();
      await openItems("Personal");

      expect(document.body.textContent).toContain("No todos in this list yet.");
      wrapper.unmount();
    });

    it("User opens items for different lists", async () => {
      const personal = { id: 2, name: "Personal", userId: 1 };
      const work = { id: 3, name: "Work", userId: 1 };
      listServices.getLists.mockResolvedValue({ data: [work, personal] });
      todoServices.getTodos.mockImplementation((listId) => {
        if (listId === personal.id) {
          return Promise.resolve({
            data: [{ id: 20, listId: personal.id, title: "Call mom", completed: false }],
          });
        }

        return Promise.resolve({
          data: [
            { id: 21, listId: work.id, title: "Email client", completed: false },
            { id: 22, listId: work.id, title: "Write report", completed: false },
          ],
        });
      });

      const { wrapper } = await mountDashboard();
      await openItems("Personal");
      expect(document.body.textContent).toContain("Call mom");
      expect(document.body.textContent).not.toContain("Email client");

      clickButton("Close");
      await flushPromises();
      await openItems("Work");

      expect(document.body.textContent).toContain("Email client");
      expect(document.body.textContent).toContain("Write report");
      expect(document.body.textContent).not.toContain("Call mom");
      wrapper.unmount();
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [milk] })
        .mockResolvedValueOnce({ data: [{ ...milk, completed: true }] });
      todoServices.updateTodo.mockResolvedValue({ data: { ...milk, completed: true } });

      const { wrapper } = await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Completed Buy milk"]').click();
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: true });
      expect(document.querySelector(".text-decoration-line-through").textContent).toContain("Buy milk");
      wrapper.unmount();
    });

    it("User marks a completed todo as incomplete", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [{ ...milk, completed: true }] })
        .mockResolvedValueOnce({ data: [milk] });
      todoServices.updateTodo.mockResolvedValue({ data: milk });

      const { wrapper } = await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Completed Buy milk"]').click();
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: false });
      expect(document.querySelector(".text-decoration-line-through")).toBeNull();
      wrapper.unmount();
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [milk] })
        .mockResolvedValueOnce({ data: [{ ...milk, title: "Buy oat milk" }] });
      todoServices.updateTodo.mockResolvedValue({ data: { ...milk, title: "Buy oat milk" } });

      const { wrapper } = await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Edit todo"]').click();
      await flushPromises();
      await setTodoTitle("Buy oat milk");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { title: "Buy oat milk" });
      expect(document.body.textContent).toContain("Buy oat milk");
      wrapper.unmount();
    });

    it("User deletes a todo", async () => {
      listServices.getLists.mockResolvedValue({ data: [groceries] });
      todoServices.getTodos.mockResolvedValueOnce({ data: [milk] }).mockResolvedValueOnce({ data: [] });
      todoServices.deleteTodo.mockResolvedValue({ data: milk });

      const { wrapper } = await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Delete todo"]').click();
      await flushPromises();
      clickButton("Delete");
      await flushPromises();

      expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(document.body.textContent).toContain("No todos in this list yet.");
      const titles = [...document.querySelectorAll(".v-list-item-title")].map((element) => element.textContent.trim());
      expect(titles).not.toContain("Buy milk");
      wrapper.unmount();
    });
  });
});
