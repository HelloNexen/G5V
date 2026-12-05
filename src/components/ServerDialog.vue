<template>
  <v-container>
    <v-dialog shake v-model="show" persistent max-width="800px">
      <v-card color="lighten-4">
        <v-card-title>
          <span class="headline">
            {{ title }}
          </span>
        </v-card-title>
        <v-card-text>
          <v-form ref="serverForm">
            <v-card-text>
              <v-container>
                <v-row>
                  <v-col cols="12">
                    <v-alert
                      border="bottom"
                      color="secondary darken-1"
                      dark
                      icon="mdi-information-outline"
                      v-html="$t('ServerCreate.Get5Help')"
                    >
                    </v-alert>
                  </v-col>
                  <v-col cols="12">
                    <v-text-field
                      v-model="serverInfo.display_name"
                      ref="ServerName"
                      :label="$t('ServerCreate.FormDisplayName')"
                      required
                      :rules="[
                        () => !!serverInfo.display_name || $t('misc.Required')
                      ]"
                    />
                  </v-col>
                  <v-col cols="12" sm="12" md="12" lg="8">
                    <v-text-field
                      v-model="serverInfo.ip_string"
                      :label="$t('ServerCreate.FormServerIP')"
                      :hint="$t('ServerCreate.FormServerHint')"
                      ref="HostName"
                      required
                      :rules="[
                        () => !!serverInfo.ip_string || $t('misc.Required')
                      ]"
                    />
                  </v-col>
                  <v-col cols="12" sm="12" md="12" lg="4">
                    <v-text-field
                      v-model="serverInfo.port"
                      :label="$t('ServerCreate.FormServerPort')"
                      ref="Port"
                      type="number"
                      :rules="[
                        () => !!serverInfo.port || $t('misc.Required'),
                        () =>
                          (serverInfo.port > 0 && serverInfo.port < 65536) ||
                          $t('ServerCreate.PortRangeIncorrect')
                      ]"
                    />
                  </v-col>
                  <v-col cols="12" sm="12" md="12" lg="4">
                    <v-text-field
                      v-model.number="serverInfo.gotv_port"
                      :label="$t('ServerCreate.FormGOTVPort')"
                      ref="GotvPort"
                      type="number"
                      :rules="[
                        () =>
                          serverInfo.gotv_port == null ||
                          (serverInfo.gotv_port > 0 &&
                            serverInfo.gotv_port < 65536) ||
                          $t('ServerCreate.PortRangeIncorrect')
                      ]"
                    />
                  </v-col>
                  <v-col cols="12" sm="12" md="12" lg="10">
                    <v-text-field
                      v-model="serverInfo.rcon_password"
                      :label="$t('ServerCreate.FormRCONPassword')"
                      :append-icon="showPass ? 'mdi-eye' : 'mdi-eye-off'"
                      :type="showPass ? 'text' : 'password'"
                      name="rcon_password"
                      ref="password"
                      @click:append="showPass = !showPass"
                    />
                  </v-col>
                  <v-col cols="12" sm="12" md="12" lg="2">
                    <v-switch
                      v-model="serverInfo.public_server"
                      :label="$t('ServerCreate.FormPublicServer')"
                      ref="public_server"
                    />
                  </v-col>
                  <v-col cols="12" sm="12" md="12" lg="2">
                    <v-select
                      :items="flags"
                      v-model="serverInfo.flag"
                      :label="$t('MyServers.Flag')"
                    />
                  </v-col>
                  <v-col cols="1" align-self="center">
                    <img
                      :src="get_flag_link(serverInfo)"
                      style="border-radius: 5px;"
                    />
                  </v-col>
                </v-row>
                <v-divider class="my-2" />
                <v-row>
                  <v-col cols="12">
                    <v-switch
                      v-model="ptero.enabled"
                      :label="$t('Pterodactyl.Managed')"
                      :hint="$t('Pterodactyl.Explain')"
                      persistent-hint
                      :loading="pteroLoading"
                      :disabled="pteroLoading"
                    />
                  </v-col>
                  <template v-if="ptero.enabled">
                    <v-col v-if="!pteroAllowed" cols="12">
                      <v-alert dense outlined type="info" class="mb-0">
                        {{ $t("Pterodactyl.AdminsOnly") }}
                      </v-alert>
                    </v-col>
                    <v-col cols="12" md="5">
                      <v-select
                        v-model="ptero.panel_id"
                        :items="panels"
                        item-text="name"
                        item-value="id"
                        :label="$t('Pterodactyl.Panel')"
                        :hint="panels.length ? '' : $t('Pterodactyl.NoPanels')"
                        persistent-hint
                        :disabled="!pteroAllowed"
                        :loading="pteroLoading"
                        :rules="[v => !!v || $t('misc.Required')]"
                        @change="loadPanelServers"
                      />
                    </v-col>
                    <v-col cols="12" md="7">
                      <v-autocomplete
                        v-model="ptero.server_id"
                        :items="panelServerItems"
                        item-text="text"
                        item-value="identifier"
                        :label="$t('Pterodactyl.Server')"
                        :hint="
                          panelServersError || $t('Pterodactyl.ServerHint')
                        "
                        persistent-hint
                        :error="!!panelServersError"
                        :loading="loadingPanelServers"
                        :disabled="!ptero.panel_id || !pteroAllowed"
                        :rules="[v => !!v || $t('misc.Required')]"
                        @change="panelServerChosen"
                      >
                        <template v-slot:item="{ item }">
                          <v-list-item-content>
                            <v-list-item-title>
                              {{ item.name }}
                              <v-chip
                                v-if="item.cs2"
                                x-small
                                color="primary"
                                class="ml-1"
                              >
                                CS2
                              </v-chip>
                              <v-chip
                                v-if="
                                  item.used_by &&
                                    item.used_by.id !== serverInfo.id
                                "
                                x-small
                                color="warning"
                                class="ml-1"
                              >
                                {{
                                  $t("Pterodactyl.UsedBy", {
                                    server: item.used_by.display_name
                                  })
                                }}
                              </v-chip>
                            </v-list-item-title>
                            <v-list-item-subtitle>
                              {{ item.identifier }}
                              <span v-if="item.ip">
                                · {{ item.ip }}:{{ item.port }}</span
                              >
                              <span v-if="item.egg"> · {{ item.egg }}</span>
                            </v-list-item-subtitle>
                          </v-list-item-content>
                        </template>
                      </v-autocomplete>
                    </v-col>
                    <v-col cols="12" md="4">
                      <v-text-field
                        v-model.number="ptero.shutdown_delay"
                        type="number"
                        :label="$t('Pterodactyl.ShutdownDelay')"
                        :hint="$t('Pterodactyl.ShutdownDelayHint')"
                        persistent-hint
                        :disabled="!pteroAllowed"
                        :rules="[
                          () =>
                            (Number.isInteger(ptero.shutdown_delay) &&
                              ptero.shutdown_delay >= 0 &&
                              ptero.shutdown_delay <= 3600) ||
                            '0 - 3600'
                        ]"
                      />
                    </v-col>
                    <v-col
                      cols="12"
                      md="8"
                      class="d-flex align-center"
                      v-if="serverInfo.id != null && pteroAllowed"
                    >
                      <v-btn
                        small
                        outlined
                        color="primary"
                        :loading="pteroTesting"
                        :disabled="!ptero.panel_id || !ptero.server_id"
                        @click="testPterodactyl()"
                      >
                        <v-icon left small>mdi-connection</v-icon>
                        {{ $t("Pterodactyl.Test") }}
                      </v-btn>
                      <span
                        v-if="pteroTestResult"
                        class="ml-3"
                        :class="
                          pteroTestResult.ok ? 'success--text' : 'error--text'
                        "
                      >
                        {{ pteroTestResult.text }}
                      </span>
                    </v-col>
                  </template>
                </v-row>
              </v-container>
            </v-card-text>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            color="darken-1"
            text
            @click.stop="show = false"
            :disabled="serverLoading"
          >
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn
            color="primary"
            text
            @click="saveServer()"
            :loading="serverLoading"
            :disabled="serverLoading"
          >
            {{ $t("misc.Save") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <!-- The panel server is used by another game server. -->
    <v-dialog v-model="pteroConflictDialog" max-width="520" persistent>
      <v-card>
        <v-card-title class="headline">
          {{ $t("Pterodactyl.ConflictTitle") }}
        </v-card-title>
        <v-card-text>
          {{
            $t("Pterodactyl.ConflictText", {
              server: pteroConflict ? pteroConflict.display_name : ""
            })
          }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="resolvePteroConflict(false)">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="error" text @click="resolvePteroConflict(true)">
            {{ $t("Pterodactyl.ConflictReplace") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-bottom-sheet v-model="responseSheet" inset persistent>
      <v-sheet class="text-center" height="200px">
        <v-btn
          class="mt-6"
          text
          color="success"
          @click="
            responseSheet = !responseSheet;
            response = '';
          "
        >
          {{ $t("misc.Close") }}
        </v-btn>
        <div class="my-3">
          {{ response }}
        </div>
      </v-sheet>
    </v-bottom-sheet>
  </v-container>
</template>

<script>
export default {
  props: {
    value: Boolean,
    serverInfo: Object,
    title: String
  },
  computed: {
    panelServerItems() {
      return this.panelServers.map(s => ({
        ...s,
        text: `${s.name} (${s.identifier})`
      }));
    },
    show: {
      get() {
        return this.value;
      },
      set(value) {
        if (!value) {
          this.$nextTick(() => {
            this.$refs.serverForm.resetValidation();
          });
        }
        this.$emit("input", value);
      }
    }
  },
  data() {
    return {
      showPass: false,
      response: "",
      responseSheet: false,
      serverLoading: false,
      flags: [],
      ptero: this.emptyPtero(),
      pteroLoading: false,
      pteroTesting: false,
      pteroTestResult: null,
      // Panels of Pterodactyl management: only admins can choose them.
      pteroAllowed: false,
      panels: [],
      panelServers: [],
      panelServersError: "",
      loadingPanelServers: false,
      pteroConflict: null,
      pteroConflictDialog: false,
      pteroConflictAnswer: null
    };
  },
  created() {
    this.flags = this.GetFlags();
  },
  watch: {
    value(open) {
      if (open) this.loadPterodactyl();
    }
  },
  methods: {
    emptyPtero() {
      return {
        enabled: false,
        wasEnabled: false,
        panel_id: null,
        server_id: "",
        shutdown_delay: 150
      };
    },
    pteroPayload(force = false) {
      return {
        panel_id: this.ptero.panel_id,
        server_id: this.ptero.server_id,
        shutdown_delay: this.ptero.shutdown_delay,
        force
      };
    },
    async loadPterodactyl() {
      this.ptero = this.emptyPtero();
      this.pteroTestResult = null;
      this.panelServers = [];
      this.panelServersError = "";
      this.pteroLoading = true;
      // The panels are shared: only admins choose them (the API answers 403 to the others).
      const panels = await this.GetPterodactylPanelOptions();
      this.pteroAllowed = panels.ok;
      this.panels = panels.ok ? panels.panels : [];
      if (this.serverInfo?.id != null) {
        const res = await this.GetServerPterodactyl(this.serverInfo.id);
        if (res) {
          this.ptero = {
            enabled: !!res.enabled,
            wasEnabled: !!res.enabled,
            panel_id: res.panel_id,
            server_id: res.server_id || "",
            shutdown_delay:
              res.shutdown_delay != null ? Number(res.shutdown_delay) : 150
          };
          // The panel of the server is listed, even for those who cannot choose another one.
          if (res.panel_id && !this.panels.some(p => p.id === res.panel_id)) {
            this.panels.push({ id: res.panel_id, name: res.panel_name });
          }
        }
      }
      this.pteroLoading = false;
      if (this.ptero.panel_id && this.pteroAllowed) this.loadPanelServers();
    },
    // The servers of the chosen panel, to choose the one of this game server by name.
    async loadPanelServers() {
      this.panelServers = [];
      this.panelServersError = "";
      if (!this.ptero.panel_id) return;
      this.loadingPanelServers = true;
      const res = await this.GetPterodactylPanelServers(this.ptero.panel_id);
      this.loadingPanelServers = false;
      if (!res.ok) {
        this.panelServersError = res.message;
        return;
      }
      this.panelServers = res.servers;
      if (
        this.ptero.server_id &&
        !res.servers.some(s => s.identifier === this.ptero.server_id)
      ) {
        this.panelServersError = this.$t("Pterodactyl.ServerNotOnPanel", {
          server: this.ptero.server_id
        });
      }
    },
    // A panel server chosen: its address fills the empty fields of the game server.
    panelServerChosen(identifier) {
      const server = this.panelServers.find(s => s.identifier === identifier);
      if (!server) return;
      if (!this.serverInfo.ip_string && server.ip)
        this.$set(this.serverInfo, "ip_string", server.ip);
      if (!this.serverInfo.port && server.port)
        this.$set(this.serverInfo, "port", server.port);
      if (!this.serverInfo.display_name)
        this.$set(this.serverInfo, "display_name", server.name);
    },
    async testPterodactyl() {
      this.pteroTesting = true;
      this.pteroTestResult = null;
      const res = await this.TestServerPterodactyl(
        this.serverInfo.id,
        this.pteroPayload()
      );
      this.pteroTesting = false;
      this.pteroTestResult = {
        ok: res.ok,
        text: res.ok
          ? this.$t("Pterodactyl.Connected", {
              name: res.name,
              state: res.state
            })
          : res.message
      };
    },
    // Asks whether to take the panel server from the game server using it. Resolves true when confirmed.
    askPteroConflict(conflict) {
      this.pteroConflict = conflict;
      this.pteroConflictDialog = true;
      return new Promise(resolve => (this.pteroConflictAnswer = resolve));
    },
    resolvePteroConflict(replace) {
      this.pteroConflictDialog = false;
      if (this.pteroConflictAnswer) this.pteroConflictAnswer(replace);
      this.pteroConflictAnswer = null;
    },
    /** Saves (or removes) the Pterodactyl settings once the server itself is saved. Returns an error text or null. */
    async savePterodactyl(serverId) {
      if (serverId == null) return null;
      let res;
      if (this.ptero.enabled && this.pteroAllowed) {
        res = await this.SaveServerPterodactyl(serverId, this.pteroPayload());
        if (!res.ok && res.status === 409 && res.conflict) {
          if (!(await this.askPteroConflict(res.conflict)))
            return this.$t("Pterodactyl.NotSavedConflict");
          res = await this.SaveServerPterodactyl(
            serverId,
            this.pteroPayload(true)
          );
        }
      } else if (!this.ptero.enabled && this.ptero.wasEnabled)
        res = await this.SaveServerPterodactyl(serverId, { enabled: false });
      else return null;
      return res.ok
        ? null
        : `${this.$t("Pterodactyl.SaveError")} ${res.message}`;
    },
    async saveServer() {
      let refreshGrid = true;
      if (this.$refs.serverForm.validate()) {
        this.serverLoading = true;
        let serverRes;
        let serverObj = [
          {
            ip_string: this.serverInfo.ip_string,
            port: this.serverInfo.port,
            display_name: this.serverInfo.display_name,
            rcon_password: this.serverInfo.rcon_password,
            public_server:
              this.serverInfo.public_server == null
                ? false
                : this.serverInfo.public_server,
            flag: this.serverInfo.flag,
            gotv_port: this.serverInfo.gotv_port
          }
        ];
        let serverId = this.serverInfo.id;
        if (this.serverInfo.id == null) {
          const inserted = await this.InsertServerWithId(serverObj);
          serverRes = inserted.message;
          serverId = inserted.id;
        } else {
          serverObj[0].server_id = this.serverInfo.id;
          serverRes = await this.UpdateServer(serverObj);
        }
        if (serverRes.includes("inserted"))
          this.response = this.$t("ServerCreate.MessageRegisterSuccess");
        else if (serverRes.includes("updated")) {
          this.response = this.$t("ServerCreate.MessageeEditSuccess");
          refreshGrid = false;
        } else this.response = serverRes;
        const pteroError = await this.savePterodactyl(serverId);
        if (pteroError) this.response = `${this.response} ${pteroError}`;
        // The table shows which servers are managed by Pterodactyl.
        if (this.ptero.enabled !== this.ptero.wasEnabled) refreshGrid = true;
        this.$emit("is-new-server", refreshGrid);
        this.responseSheet = true;
        this.show = false;
        this.serverLoading = false;
      }
    }
  }
};
</script>
