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
                    <v-col cols="12" md="8">
                      <v-text-field
                        v-model.trim="ptero.panel_url"
                        :label="$t('Pterodactyl.PanelUrl')"
                        :placeholder="$t('Pterodactyl.PanelUrlHint')"
                        :rules="[() => validPanelUrl() || $t('misc.Required')]"
                      />
                    </v-col>
                    <v-col cols="12" md="4">
                      <v-text-field
                        v-model.trim="ptero.server_id"
                        :label="$t('Pterodactyl.ServerId')"
                        :hint="$t('Pterodactyl.ServerIdHint')"
                        placeholder="8f79584a"
                        :rules="[
                          () => validPteroId() || $t('Pterodactyl.ServerIdHint')
                        ]"
                      />
                    </v-col>
                    <v-col cols="12" md="8">
                      <v-text-field
                        v-model.trim="ptero.api_key"
                        :label="$t('Pterodactyl.ApiKey')"
                        :hint="$t('Pterodactyl.ApiKeyHint')"
                        persistent-hint
                        :placeholder="
                          ptero.api_key_set ? $t('Pterodactyl.KeepPlaceholder') : 'ptlc_...'
                        "
                        :append-icon="showPteroKey ? 'mdi-eye' : 'mdi-eye-off'"
                        :type="showPteroKey ? 'text' : 'password'"
                        autocomplete="new-password"
                        @click:append="showPteroKey = !showPteroKey"
                        :rules="[
                          () =>
                            ptero.api_key_set ||
                            !!ptero.api_key ||
                            $t('misc.Required')
                        ]"
                      />
                    </v-col>
                    <v-col cols="12" md="4">
                      <v-text-field
                        v-model.number="ptero.shutdown_delay"
                        type="number"
                        :label="$t('Pterodactyl.ShutdownDelay')"
                        :hint="$t('Pterodactyl.ShutdownDelayHint')"
                        persistent-hint
                        :rules="[
                          () =>
                            (Number.isInteger(ptero.shutdown_delay) &&
                              ptero.shutdown_delay >= 0 &&
                              ptero.shutdown_delay <= 3600) ||
                            '0 - 3600'
                        ]"
                      />
                    </v-col>
                    <v-col cols="12" v-if="serverInfo.id != null">
                      <v-btn
                        small
                        outlined
                        color="primary"
                        :loading="pteroTesting"
                        @click="testPterodactyl()"
                      >
                        <v-icon left small>mdi-connection</v-icon>
                        {{ $t("Pterodactyl.Test") }}
                      </v-btn>
                      <span
                        v-if="pteroTestResult"
                        class="ml-3"
                        :class="pteroTestResult.ok ? 'success--text' : 'error--text'"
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
      showPteroKey: false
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
        panel_url: "",
        server_id: "",
        api_key: "",
        api_key_set: false,
        shutdown_delay: 150
      };
    },
    validPanelUrl() {
      return /^https?:\/\/\S+$/i.test(this.ptero.panel_url || "");
    },
    validPteroId() {
      return /^[0-9a-f]{8}(-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$/i.test(
        this.ptero.server_id || ""
      );
    },
    pteroPayload() {
      return {
        panel_url: this.ptero.panel_url,
        server_id: this.ptero.server_id,
        api_key: this.ptero.api_key,
        shutdown_delay: this.ptero.shutdown_delay
      };
    },
    async loadPterodactyl() {
      this.ptero = this.emptyPtero();
      this.pteroTestResult = null;
      this.showPteroKey = false;
      if (this.serverInfo?.id == null) return;
      this.pteroLoading = true;
      const res = await this.GetServerPterodactyl(this.serverInfo.id);
      this.pteroLoading = false;
      if (!res) return;
      this.ptero = {
        enabled: !!res.enabled,
        wasEnabled: !!res.enabled,
        panel_url: res.panel_url || "",
        server_id: res.server_id || "",
        api_key: "",
        api_key_set: !!res.api_key_set,
        shutdown_delay:
          res.shutdown_delay != null ? Number(res.shutdown_delay) : 150
      };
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
          ? this.$t("Pterodactyl.Connected", { name: res.name, state: res.state })
          : res.message
      };
    },
    /** Saves (or removes) the Pterodactyl settings once the server itself is saved. Returns an error text or null. */
    async savePterodactyl(serverId) {
      if (serverId == null) return null;
      let res;
      if (this.ptero.enabled)
        res = await this.SaveServerPterodactyl(serverId, this.pteroPayload());
      else if (this.ptero.wasEnabled)
        res = await this.SaveServerPterodactyl(serverId, { enabled: false });
      else return null;
      return res.ok ? null : `${this.$t("Pterodactyl.SaveError")} ${res.message}`;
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
