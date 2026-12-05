<template>
  <v-container class="pterodactyl-management" fluid>
    <v-card v-if="user.super_admin">
      <v-card-title>
        <v-icon left>mdi-server</v-icon>
        {{ $t("PterodactylManagement.Title") }}
        <v-spacer />
        <v-btn color="primary" class="mr-4" @click="openEdit(null)">
          <v-icon left>mdi-plus</v-icon>
          {{ $t("PterodactylManagement.Add") }}
        </v-btn>
        <TableSearch v-model="search" />
      </v-card-title>
      <v-card-subtitle>{{
        $t("PterodactylManagement.Explain")
      }}</v-card-subtitle>
      <v-data-table
        :headers="headers"
        :items="panels"
        :search="search"
        :loading="loading"
        item-key="id"
      >
        <template v-slot:item.url="{ item }">
          <a :href="item.url" target="_blank" rel="noopener">{{ item.url }}</a>
        </template>
        <template v-slot:item.servers="{ item }">
          <v-chip
            v-for="server in item.servers"
            :key="server.id"
            x-small
            class="ma-1"
            color="primary"
            :to="{ path: '/servers', query: { edit: server.id } }"
          >
            {{ server.display_name }}
            <span>&nbsp;· {{ server.pterodactyl_server_id }}</span>
          </v-chip>
        </template>
        <template v-slot:item.actions="{ item }">
          <v-btn icon small @click="openEdit(item)">
            <v-icon small>mdi-pencil</v-icon>
          </v-btn>
          <v-btn icon small @click="askDelete(item)">
            <v-icon small color="error">mdi-delete</v-icon>
          </v-btn>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="editDialog" max-width="640" persistent>
      <v-card>
        <v-card-title class="headline">
          {{
            edited.id
              ? $t("PterodactylManagement.Edit")
              : $t("PterodactylManagement.Add")
          }}
        </v-card-title>
        <v-card-text>
          <v-form ref="panelForm">
            <v-row dense>
              <v-col cols="12">
                <v-text-field
                  v-model="edited.name"
                  :label="$t('PterodactylManagement.Name')"
                  :hint="$t('PterodactylManagement.NameHint')"
                  persistent-hint
                />
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model.trim="edited.url"
                  :label="$t('Pterodactyl.PanelUrl')"
                  :placeholder="$t('Pterodactyl.PanelUrlHint')"
                  :rules="[
                    v =>
                      /^https?:\/\/\S+$/i.test(v || '') || $t('misc.Required')
                  ]"
                />
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model.trim="edited.api_key"
                  :label="$t('Pterodactyl.ApiKey')"
                  :hint="$t('PterodactylManagement.ApiKeyHint')"
                  persistent-hint
                  :placeholder="
                    edited.api_key_set
                      ? $t('Pterodactyl.KeepPlaceholder')
                      : 'ptlc_...'
                  "
                  :append-icon="showKey ? 'mdi-eye' : 'mdi-eye-off'"
                  :type="showKey ? 'text' : 'password'"
                  autocomplete="new-password"
                  @click:append="showKey = !showKey"
                  :rules="[
                    v => edited.api_key_set || !!v || $t('misc.Required')
                  ]"
                />
              </v-col>
              <v-col cols="12">
                <v-btn small outlined :loading="testing" @click="test">
                  <v-icon left small>mdi-connection</v-icon>
                  {{ $t("Pterodactyl.Test") }}
                </v-btn>
                <span
                  v-if="testResult"
                  class="ml-3"
                  :class="testResult.ok ? 'success--text' : 'error--text'"
                >
                  {{ testResult.text }}
                </span>
              </v-col>
            </v-row>
          </v-form>
          <v-alert v-if="formMessage" dense type="error" class="mt-3">
            {{ formMessage }}
          </v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="editDialog = false">{{
            $t("misc.Cancel")
          }}</v-btn>
          <v-btn color="primary" text :loading="saving" @click="save">
            {{ $t("misc.Save") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="520">
      <v-card v-if="toDelete">
        <v-card-title class="headline">
          {{ $t("PterodactylManagement.DeleteTitle", { name: toDelete.name }) }}
        </v-card-title>
        <v-card-text>
          {{ $t("PterodactylManagement.DeleteText") }}
          <div v-if="toDelete.servers.length" class="mt-2">
            <v-chip
              v-for="server in toDelete.servers"
              :key="server.id"
              x-small
              class="ma-1"
            >
              {{ server.display_name }}
            </v-chip>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="deleteDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="error" text :loading="deleting" @click="remove">
            {{ $t("PterodactylManagement.Delete") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar" :color="snackbarColor" timeout="6000">
      {{ snackbarText }}
    </v-snackbar>
  </v-container>
</template>

<script>
import TableSearch from "@/components/TableSearch";

const EMPTY_PANEL = () => ({
  id: null,
  name: "",
  url: "",
  api_key: "",
  api_key_set: false
});

export default {
  name: "PterodactylManagement",
  components: { TableSearch },
  data() {
    return {
      user: { super_admin: false },
      panels: [],
      loading: false,
      search: "",
      editDialog: false,
      edited: EMPTY_PANEL(),
      showKey: false,
      testing: false,
      testResult: null,
      saving: false,
      formMessage: "",
      deleteDialog: false,
      toDelete: null,
      deleting: false,
      snackbar: false,
      snackbarText: "",
      snackbarColor: "success"
    };
  },
  computed: {
    headers() {
      return [
        { text: this.$t("PterodactylManagement.Name"), value: "name" },
        { text: this.$t("Pterodactyl.PanelUrl"), value: "url" },
        {
          text: this.$t("PterodactylManagement.Servers"),
          value: "servers",
          sortable: false
        },
        { text: "", value: "actions", sortable: false, align: "end" }
      ];
    }
  },
  async created() {
    this.user = await this.IsLoggedIn();
    if (this.user.super_admin) await this.load();
  },
  methods: {
    notify(text, color = "success") {
      this.snackbarText = text;
      this.snackbarColor = color;
      this.snackbar = true;
    },
    async load() {
      this.loading = true;
      const res = await this.GetPterodactylPanels();
      this.loading = false;
      if (!res.ok) return this.notify(res.message, "error");
      this.panels = res.panels;
    },
    openEdit(panel) {
      this.edited = panel
        ? { ...EMPTY_PANEL(), ...panel, api_key: "" }
        : EMPTY_PANEL();
      this.showKey = false;
      this.testResult = null;
      this.formMessage = "";
      this.editDialog = true;
      this.$nextTick(() => this.$refs.panelForm?.resetValidation());
    },
    payload() {
      const body = {
        id: this.edited.id,
        name: this.edited.name,
        url: this.edited.url
      };
      if (this.edited.api_key) body.api_key = this.edited.api_key;
      return body;
    },
    async test() {
      this.testing = true;
      this.testResult = null;
      const res = await this.TestPterodactylPanel(this.payload());
      this.testing = false;
      this.testResult = {
        ok: res.ok,
        text: res.ok
          ? this.$t("PterodactylManagement.Connected", {
              account: res.account,
              servers: res.servers
            })
          : res.message
      };
    },
    async save() {
      if (!this.$refs.panelForm.validate()) return;
      this.saving = true;
      this.formMessage = "";
      const res = await this.SavePterodactylPanel(
        this.edited.id,
        this.payload()
      );
      this.saving = false;
      if (!res.ok) {
        this.formMessage = res.message;
        return;
      }
      this.editDialog = false;
      this.notify(
        this.$t("PterodactylManagement.Saved", {
          account: res.test.account,
          servers: res.test.servers
        })
      );
      await this.load();
    },
    askDelete(panel) {
      this.toDelete = panel;
      this.deleteDialog = true;
    },
    async remove() {
      this.deleting = true;
      const res = await this.DeletePterodactylPanel(this.toDelete.id);
      this.deleting = false;
      this.deleteDialog = false;
      if (!res.ok) return this.notify(res.message, "error");
      this.notify(this.$t("PterodactylManagement.Deleted"));
      await this.load();
    }
  }
};
</script>
