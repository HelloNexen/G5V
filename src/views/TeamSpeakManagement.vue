<template>
  <v-container class="teamspeak-management" fluid>
    <v-card v-if="user.super_admin">
      <v-card-title>
        <v-icon left>mdi-headset</v-icon>
        {{ $t("TeamSpeakManagement.Title") }}
        <v-spacer />
        <v-btn
          outlined
          color="warning"
          class="mr-4"
          :disabled="!assignedTeams(servers).length"
          @click="askUnassign(null)"
        >
          <v-icon left>mdi-link-variant-off</v-icon>
          {{ $t("TeamSpeakManagement.UnassignAll") }}
        </v-btn>
        <v-btn color="primary" class="mr-4" @click="openEdit(null)">
          <v-icon left>mdi-plus</v-icon>
          {{ $t("TeamSpeakManagement.Add") }}
        </v-btn>
        <TableSearch v-model="search" />
      </v-card-title>
      <v-card-subtitle>{{ $t("TeamSpeakManagement.Explain") }}</v-card-subtitle>
      <v-data-table
        :headers="headers"
        :items="servers"
        :search="search"
        :loading="loading"
        item-key="id"
      >
        <template v-slot:item.address="{ item }">
          {{ item.host }}:{{ item.query_port }}
          <span class="text--secondary"
            >(sid {{ item.virtual_server_id }})</span
          >
        </template>
        <template v-slot:item.groups="{ item }">
          <v-tooltip bottom :disabled="!item.last_error">
            <template v-slot:activator="{ on, attrs }">
              <v-chip
                small
                :color="groupsColor(item)"
                dark
                v-bind="attrs"
                v-on="on"
              >
                {{
                  groupsReady(item)
                    ? $t("TeamSpeakManagement.GroupsReady")
                    : $t("TeamSpeakManagement.GroupsMissing")
                }}
              </v-chip>
            </template>
            <span>{{ item.last_error }}</span>
          </v-tooltip>
        </template>
        <template v-slot:item.teams="{ item }">
          <v-chip
            v-for="team in item.teams"
            :key="team.team_id"
            x-small
            class="ma-1"
            :color="team.enabled ? 'primary' : ''"
            :to="'/teams/' + team.team_id"
          >
            {{ team.team_name }}
            <span v-if="team.channel_name"
              >&nbsp;· {{ team.channel_name }}</span
            >
          </v-chip>
        </template>
        <template v-slot:item.actions="{ item }">
          <v-btn icon small @click="openEdit(item)">
            <v-icon small>mdi-pencil</v-icon>
          </v-btn>
          <v-btn
            icon
            small
            :loading="settingUp === item.id"
            :title="$t('TeamSpeakManagement.Setup')"
            @click="setup(item)"
          >
            <v-icon small>mdi-account-group</v-icon>
          </v-btn>
          <v-btn
            icon
            small
            :disabled="!item.teams.length"
            :title="$t('TeamSpeakManagement.Unassign')"
            @click="askUnassign(item)"
          >
            <v-icon small color="warning">mdi-link-variant-off</v-icon>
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
              ? $t("TeamSpeakManagement.Edit")
              : $t("TeamSpeakManagement.Add")
          }}
        </v-card-title>
        <v-card-text>
          <v-form ref="serverForm">
            <v-row dense>
              <v-col cols="12">
                <v-text-field
                  v-model="edited.name"
                  :label="$t('TeamSpeakManagement.Name')"
                  :hint="$t('TeamSpeakManagement.NameHint')"
                  persistent-hint
                />
              </v-col>
              <v-col cols="12" md="8">
                <v-text-field
                  v-model="edited.host"
                  :label="$t('TeamSpeak.Host')"
                  :rules="[v => !!v || $t('misc.Required')]"
                />
              </v-col>
              <v-col cols="6" md="4">
                <v-text-field
                  v-model.number="edited.query_port"
                  type="number"
                  :label="$t('TeamSpeak.QueryPort')"
                />
              </v-col>
              <v-col cols="6" md="4">
                <v-text-field
                  v-model.number="edited.virtual_server_id"
                  type="number"
                  :label="$t('TeamSpeak.VirtualServerId')"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="edited.login"
                  :label="$t('TeamSpeak.Login')"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  v-model="edited.password"
                  type="password"
                  autocomplete="new-password"
                  :label="$t('TeamSpeak.Password')"
                  :placeholder="
                    edited.has_password ? $t('TeamSpeak.KeepPlaceholder') : ''
                  "
                  persistent-placeholder
                />
              </v-col>
              <v-col cols="12">
                <v-btn small outlined :loading="testing" @click="test">
                  <v-icon left small>mdi-connection</v-icon>
                  {{ $t("TeamSpeakManagement.Test") }}
                </v-btn>
                <span
                  v-if="testResult"
                  class="ml-3"
                  :class="testResult.ok ? 'success--text' : 'error--text'"
                >
                  {{ testResult.text }}
                </span>
              </v-col>
              <v-col cols="12">
                <v-alert dense outlined type="info" class="mb-0">
                  {{ $t("TeamSpeakManagement.SaveExplain") }}
                </v-alert>
              </v-col>
            </v-row>
          </v-form>
          <v-alert
            v-if="formMessage"
            dense
            :type="formMessageType"
            class="mt-3"
          >
            {{ formMessage }}
          </v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="editDialog = false">{{
            $t("misc.Cancel")
          }}</v-btn>
          <v-btn color="primary" text :loading="saving" @click="save">
            {{ $t("TeamSpeakManagement.SaveAndSetup") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="520">
      <v-card v-if="toDelete">
        <v-card-title class="headline">
          {{ $t("TeamSpeakManagement.DeleteTitle", { name: toDelete.name }) }}
        </v-card-title>
        <v-card-text>
          {{ $t("TeamSpeakManagement.DeleteText") }}
          <div v-if="toDelete.teams.length" class="mt-2">
            <v-chip
              v-for="team in toDelete.teams"
              :key="team.team_id"
              x-small
              class="ma-1"
            >
              {{ team.team_name }}
            </v-chip>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="deleteDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="error" text :loading="deleting" @click="remove">
            {{ $t("TeamSpeakManagement.Delete") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="unassignDialog" max-width="520">
      <v-card>
        <v-card-title class="headline">
          {{
            unassignServer
              ? $t("TeamSpeakManagement.UnassignTitle", {
                  name: unassignServer.name
                })
              : $t("TeamSpeakManagement.UnassignAllTitle")
          }}
        </v-card-title>
        <v-card-text>
          {{ $t("TeamSpeakManagement.UnassignText") }}
          <div class="mt-2">
            <v-chip
              v-for="team in unassignTeams"
              :key="team.team_id"
              x-small
              class="ma-1"
            >
              {{ team.team_name }}
            </v-chip>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="unassignDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="warning" text :loading="unassigning" @click="unassign">
            {{ $t("TeamSpeakManagement.UnassignConfirm") }}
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

const EMPTY_SERVER = () => ({
  id: null,
  name: "",
  host: "",
  query_port: 10011,
  login: "serveradmin",
  password: "",
  virtual_server_id: 1,
  has_password: false
});

export default {
  name: "TeamSpeakManagement",
  components: { TableSearch },
  data() {
    return {
      user: { super_admin: false },
      servers: [],
      loading: false,
      search: "",
      editDialog: false,
      edited: EMPTY_SERVER(),
      testing: false,
      testResult: null,
      saving: false,
      formMessage: "",
      formMessageType: "info",
      settingUp: null,
      deleteDialog: false,
      toDelete: null,
      deleting: false,
      unassignDialog: false,
      unassignServer: null,
      unassigning: false,
      snackbar: false,
      snackbarText: "",
      snackbarColor: "success"
    };
  },
  computed: {
    headers() {
      return [
        { text: this.$t("TeamSpeakManagement.Name"), value: "name" },
        { text: this.$t("TeamSpeakManagement.Address"), value: "address" },
        {
          text: this.$t("TeamSpeakManagement.Groups"),
          value: "groups",
          sortable: false
        },
        {
          text: this.$t("TeamSpeakManagement.Teams"),
          value: "teams",
          sortable: false
        },
        { text: "", value: "actions", sortable: false, align: "end" }
      ];
    },
    unassignTeams() {
      return this.assignedTeams(
        this.unassignServer ? [this.unassignServer] : this.servers
      );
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
      const res = await this.GetTeamSpeakServers();
      this.loading = false;
      if (!res.ok) return this.notify(res.message, "error");
      // The address is searched too.
      this.servers = res.servers.map(s => ({
        ...s,
        address: `${s.host}:${s.query_port}`
      }));
    },
    groupsReady(server) {
      return (
        server.player_group_id != null &&
        server.coach_group_id != null &&
        server.stream_group_id != null
      );
    },
    groupsColor(server) {
      if (!this.groupsReady(server)) return "error";
      return server.last_error ? "warning" : "success";
    },
    openEdit(server) {
      this.edited = server
        ? { ...EMPTY_SERVER(), ...server, password: "" }
        : EMPTY_SERVER();
      this.testResult = null;
      this.formMessage = "";
      this.editDialog = true;
      this.$nextTick(() => this.$refs.serverForm?.resetValidation());
    },
    payload() {
      const body = { ...this.edited };
      delete body.has_password;
      if (!body.password) delete body.password;
      return body;
    },
    async test() {
      this.testing = true;
      this.testResult = null;
      const res = await this.TestTeamSpeakServer(this.payload());
      this.testing = false;
      this.testResult = {
        ok: res.ok,
        text: res.ok
          ? this.$t("TeamSpeakManagement.Connected", {
              name: res.name,
              version: res.version,
              clients: res.clients,
              max: res.max_clients
            })
          : res.message
      };
    },
    async save() {
      if (!this.$refs.serverForm.validate()) return;
      this.saving = true;
      this.formMessage = "";
      const res = await this.SaveTeamSpeakServer(
        this.edited.id,
        this.payload()
      );
      this.saving = false;
      if (!res.ok) {
        this.formMessage = res.message;
        this.formMessageType = "error";
        return;
      }
      this.editDialog = false;
      this.notify(
        res.warnings.length
          ? `${this.$t("TeamSpeakManagement.Saved")} ${res.warnings.join(" ")}`
          : this.$t("TeamSpeakManagement.Saved"),
        res.warnings.length ? "warning" : "success"
      );
      await this.load();
    },
    async setup(server) {
      this.settingUp = server.id;
      const res = await this.SetupTeamSpeakServer(server.id);
      this.settingUp = null;
      if (!res.ok) this.notify(res.message, "error");
      else
        this.notify(
          res.warnings.length
            ? res.warnings.join(" ")
            : this.$t("TeamSpeakManagement.SetupDone"),
          res.warnings.length ? "warning" : "success"
        );
      await this.load();
    },
    assignedTeams(servers) {
      return servers.flatMap(s => s.teams);
    },
    askUnassign(server) {
      this.unassignServer = server;
      this.unassignDialog = true;
    },
    async unassign() {
      this.unassigning = true;
      const res = await this.UnassignTeamSpeakTeams(this.unassignServer?.id);
      this.unassigning = false;
      this.unassignDialog = false;
      if (!res.ok) return this.notify(res.message, "error");
      const done = this.$t("TeamSpeakManagement.Unassigned", {
        count: res.teams
      });
      this.notify(
        res.warnings.length
          ? `${done} ${this.$t(
              "TeamSpeakManagement.UnassignWarnings"
            )} ${res.warnings.join(" | ")}`
          : done,
        res.warnings.length ? "warning" : "success"
      );
      await this.load();
    },
    askDelete(server) {
      this.toDelete = server;
      this.deleteDialog = true;
    },
    async remove() {
      this.deleting = true;
      const res = await this.DeleteTeamSpeakServer(this.toDelete.id);
      this.deleting = false;
      this.deleteDialog = false;
      if (!res.ok) return this.notify(res.message, "error");
      this.notify(this.$t("TeamSpeakManagement.Deleted"));
      await this.load();
    }
  }
};
</script>
