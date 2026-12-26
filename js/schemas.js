// Named schemas, kept in local storage as [{ name, waterDilution, schema }]. Exported files contain one of these objects.
// Apart from the name, they have the same format as savedState.
const defaultSchemaName = "Unbenannt";

const getSchemas = () => JSON.parse(localStorage.getItem("savedSchemas")) || [];

const setSchemas = (schemas) => localStorage.setItem("savedSchemas", JSON.stringify(schemas));

const findSchema = (name) => getSchemas().find((item) => item.name === name);

// Replaces a schema with the same name
const storeSchema = (item) => {
  const schemas = getSchemas();
  const index = schemas.findIndex(({ name }) => name === item.name);
  schemas.splice(index === -1 ? schemas.length : index, 1, item);
  setSchemas(schemas);
};

const deleteSchema = (name) => setSchemas(getSchemas().filter((item) => item.name !== name));

// Replaces another schema that already has the new name
const renameSchema = (oldName, newName) => {
  const schemas = getSchemas().filter((item) => item.name !== newName);
  setSchemas(schemas.map((item) => (item.name === oldName ? { ...item, name: newName } : item)));
};

// Files exported by earlier versions contain neither a name nor the water dilution
const parseSchemaFile = (text) => {
  const content = JSON.parse(text);
  const { waterDilution, schema } = getState(content);
  const rows = schema.map(({ id, dose }) => ({ id, dose }));
  if (rows.length === 0 || !rows.every(({ id, dose }) => Number.isFinite(id) && Number.isFinite(dose))) {
    throw new Error("Invalid schema");
  }
  if (!Number.isFinite(waterDilution)) throw new Error("Invalid water dilution");
  const name = content.name?.trim() || defaultSchemaName;
  return { name, waterDilution, schema: rows };
};

const downloadSchema = (name) => {
  const link = document.createElement("a");
  link.href = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(findSchema(name)))}`;
  link.download = `${name.replace(/[\\/:*?"<>|]/g, "_")}.json`;
  link.click();
};

// Confirm Modal, can be opened on top of another modal
const askForConfirmation = (question, action) =>
  new Promise((resolve) => {
    const modal = document.querySelector("#confirm-modal");
    modal.querySelector("p").textContent = question;
    modal.querySelector("button[value=confirm]").textContent = action;
    modal.returnValue = "";
    modal.addEventListener("close", () => resolve(modal.returnValue === "confirm"), { once: true });
    modal.showModal();
  });

const confirmOverwrite = async (name) =>
  !findSchema(name) ||
  askForConfirmation(
    `Ein Schema mit dem Namen „${name}“ existiert bereits. Möchtest du es überschreiben?`,
    "Überschreiben",
  );

// Save Modal
const openSaveModal = (event) => {
  document.querySelector("#save-modal-form").reset();
  document.querySelector("#save-message").textContent = "";
  toggleModal(event);
};

const saveSaveModalForm = async (event) => {
  const data = saveModalForm(event);
  if (!data) return;
  const state = getState(savedState);
  if (state.schema.length === 0) {
    document.querySelector("#save-message").textContent = "Das Schema enthält noch keine Dünger.";
    return;
  }
  const name = data.get("name").trim();
  if (!(await confirmOverwrite(name))) return;
  storeSchema({ name, ...state });
  closeModal(document.querySelector("#save-modal"));
};

// Load Modal
const openLoadModal = (event) => {
  document.querySelector("#load-message").textContent = "";
  renderSchemaList(null);
  toggleModal(event);
};

const getSelectedSchemaName = () => document.querySelector("#schema-list input[name=schema]:checked")?.value;

const updateOpenButton = () => {
  document.querySelector("#open-button").disabled = getSelectedSchemaName() === undefined;
};

// Keeps the current selection by default
const renderSchemaList = (selectedName = getSelectedSchemaName()) => {
  const schemas = getSchemas();
  document
    .querySelector("#schema-list")
    .replaceChildren(...schemas.map(({ name }) => createSchemaItem(name, name === selectedName)));
  document.querySelector("#load-modal-form").classList.toggle("hidden", schemas.length === 0);
  document.querySelector("#no-schemas").classList.toggle("hidden", schemas.length > 0);
  updateOpenButton();
};

const setSchemaItemName = (radio, nameButton, name) => {
  radio.value = name;
  radio.setAttribute("aria-label", name);
  nameButton.textContent = name;
};

const createSchemaItem = (name, selected) => {
  const item = document.querySelector("#schema-item").content.firstElementChild.cloneNode(true);
  const radio = item.querySelector("input[name=schema]");
  const nameButton = item.querySelector("button[name=rename]");
  setSchemaItemName(radio, nameButton, name);
  radio.checked = selected;
  nameButton.addEventListener("click", () => editSchemaName(radio, nameButton));
  // The name can change while the list is shown, so always read the current one
  const addAction = (action, handler) =>
    item.querySelector(`button[name=${action}]`).addEventListener("click", () => handler(nameButton.textContent));
  addAction("export", downloadSchema);
  addAction("delete", confirmDeleteSchema);
  return item;
};

const saveLoadModalForm = (event) => {
  const data = saveModalForm(event);
  const schema = findSchema(data.get("schema"));
  clearFertTable();
  Object.assign(savedState, getState(schema));
  loadState();
  saveState();
  closeModal(document.querySelector("#load-modal"));
};

const confirmDeleteSchema = async (name) => {
  if (!(await askForConfirmation(`Möchtest du das Schema „${name}“ unwiderruflich löschen?`, "Löschen"))) return;
  deleteSchema(name);
  renderSchemaList();
};

const editSchemaName = (radio, nameButton) => {
  const oldName = nameButton.textContent;
  const input = document.createElement("input");
  input.type = "text";
  input.value = oldName;
  input.setAttribute("aria-label", "Name des Schemas");
  let finished = false;

  const finish = async (save) => {
    // Removing the input or opening the confirm modal triggers another blur event
    if (finished) return;
    finished = true;
    const newName = input.value.trim();
    if (save && newName && newName !== oldName) {
      const overwrites = findSchema(newName) !== undefined;
      if (await confirmOverwrite(newName)) {
        renameSchema(oldName, newName);
        setSchemaItemName(radio, nameButton, newName);
        if (overwrites) return renderSchemaList();
      }
    }
    input.replaceWith(nameButton);
  };

  input.addEventListener("blur", () => finish(true));
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    // Escape should only end editing, not close the modal
    event.preventDefault();
    event.stopPropagation();
    finish(event.key === "Enter");
  });

  nameButton.replaceWith(input);
  input.focus();
  input.select();
};

const importSchema = async (event) => {
  const { currentTarget: input } = event;
  const message = document.querySelector("#load-message");
  message.textContent = "";
  try {
    const item = parseSchemaFile(await input.files[0].text());
    if (await confirmOverwrite(item.name)) {
      storeSchema(item);
      renderSchemaList(item.name);
    }
  } catch (error) {
    message.textContent = "Die Datei konnte nicht gelesen werden oder enthält kein gültiges Schema.";
  }
  // Allows choosing the same file again
  input.value = "";
};
