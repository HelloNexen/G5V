<template>
  <v-card v-if="accessible">
    <v-card-title>
      <v-icon left>mdi-headset</v-icon>
      {{ $t("TeamSpeak.Title") }}
      <v-spacer />
      <v-chip v-if="config && config.enabled" small :color="stateColor" dark>
        {{ $t("TeamSpeak.State." + (config.comms_state || "none")) }}
      </v-chip>
    </v-card-title>
    <v-card-text>
      <v-alert dense outlined type="info" class="mb-4">
        {{ $t("TeamSpeak.Explain") }}
      </v-alert>
      <v-alert
        v-if="config && config.enabled && config.last_error"
        dense
        type="warning"
        class="mb-4"
      >
        {{ config.last_error }}
      </v-alert>
      <v-form ref="tsForm" @submit.prevent="save">
        <v-switch
          v-model="form.enabled"
          :label="$t('TeamSpeak.Enabled')"
          hide-details
          class="mt-0 mb-2"
        />
        <v-expand-transition>
          <v-row v-if="form.enabled" dense>
            <v-col cols="12">
              <v-select
                v-model="form.server_id"
                :items="servers"
                item-text="name"
                item-value="id"
                :label="$t('TeamSpeak.Server')"
                :hint="servers.length ? '' : $t('TeamSpeak.NoServers')"
                persistent-hint
                :loading="loadingServers"
                :rules="[v => !!v || $t('misc.Required')]"
              />
            </v-col>
            <v-col cols="12">
              <v-combobox
                v-model="form.channel_name"
                :items="channelItems"
                :loading="loadingChannels"
                :disabled="!form.server_id"
                :label="$t('TeamSpeak.Channel')"
                :hint="$t('TeamSpeak.ChannelHint')"
                :error-messages="channelsError"
                persistent-hint
                :return-object="false"
                :rules="[v => !!v || $t('misc.Required')]"
                @focus="loadChannels"
                @click="loadChannels"
              >
                <template v-slot:no-data>
                  <v-list-item>
                    <v-list-item-content>
                      {{
                        loadingChannels
                          ? $t("TeamSpeak.LoadingChannels")
                          : $t("TeamSpeak.NoChannels")
                      }}
                    </v-list-item-content>
                  </v-list-item>
                </template>
              </v-combobox>
            </v-col>
            <!-- Settings of the chosen channel: 7 clients at most, Opus Voice quality 10. -->
            <v-col v-if="selectedChannel" cols="12" class="py-0">
              <v-alert
                v-if="selectedIssues.length"
                dense
                outlined
                type="warning"
                class="mb-0"
              >
                {{
                  $t("TeamSpeak.ChannelNotCompliant", {
                    channel: selectedChannel.path,
                    current: describeChannel(selectedChannel)
                  })
                }}
                <template v-slot:append>
                  <v-btn
                    small
                    outlined
                    color="warning"
                    :loading="fixingChannel"
                    @click="fixChannel"
                  >
                    {{ $t("TeamSpeak.FixChannel") }}
                  </v-btn>
                </template>
              </v-alert>
              <div v-else class="text-caption success--text">
                <v-icon small color="success">mdi-check</v-icon>
                {{ $t("TeamSpeak.ChannelCompliant") }}
              </div>
            </v-col>
            <v-col v-if="suggestions.length" cols="12">
              {{ $t("TeamSpeak.Suggestions") }}
              <v-chip
                v-for="channel in suggestions"
                :key="channel.cid"
                small
                class="ma-1"
                @click="form.channel_name = channel.path"
              >
                {{ channel.path }}
              </v-chip>
            </v-col>
            <!-- New channel with the settings of a team's channel. -->
            <v-col cols="12" md="8">
              <v-text-field
                v-model="newChannelName"
                :disabled="!form.server_id"
                :label="$t('TeamSpeak.NewChannel')"
                :hint="$t('TeamSpeak.NewChannelHint')"
                persistent-hint
                @keydown.enter.prevent="createChannel"
              />
            </v-col>
            <v-col cols="12" md="4" class="d-flex align-center">
              <v-btn
                outlined
                block
                :loading="creatingChannel"
                :disabled="!form.server_id || !newChannelName.trim()"
                @click="createChannel"
              >
                <v-icon left>mdi-plus</v-icon>
                {{ $t("TeamSpeak.CreateChannel") }}
              </v-btn>
            </v-col>
          </v-row>
        </v-expand-transition>
      </v-form>
      <v-alert v-if="creating" dense outlined type="info" class="mt-2">
        {{ $t("TeamSpeak.CreateHint") }}
      </v-alert>
      <v-alert v-if="message" dense :type="messageType" class="mt-4">
        {{ message }}
        <ul v-if="warnings.length">
          <li v-for="(warning, index) in warnings" :key="index">
            {{ warning }}
          </li>
        </ul>
      </v-alert>
    </v-card-text>
    <v-card-actions v-if="!creating">
      <v-btn
        v-if="config"
        text
        color="error"
        :loading="deleting"
        @click="remove"
      >
        {{ $t("TeamSpeak.Remove") }}
      </v-btn>
      <v-spacer />
      <v-btn color="primary" :loading="saving" @click="save()">
        {{ form.enabled ? $t("TeamSpeak.SaveAndSetup") : $t("TeamSpeak.Save") }}
      </v-btn>
    </v-card-actions>

    <template v-if="!creating && config && config.enabled && config.channel_id">
      <v-divider />
      <v-card-title class="subtitle-1">
        {{ $t("TeamSpeak.Clients", { channel: config.channel_name }) }}
        <v-spacer />
        <v-btn icon :loading="loadingClients" @click="loadClients">
          <v-icon>mdi-refresh</v-icon>
        </v-btn>
      </v-card-title>
      <v-card-text>
        <v-simple-table dense>
          <tbody>
            <tr v-if="!clients.length">
              <td colspan="3">{{ $t("TeamSpeak.NoClients") }}</td>
            </tr>
            <tr v-for="client in clients" :key="client.clid">
              <td>{{ client.nickname }}</td>
              <td>
                <v-chip x-small :color="roles[client.role].color" dark>
                  {{ roles[client.role].name }}
                </v-chip>
              </td>
              <td class="text-right">
                <v-btn
                  v-for="role in otherRoles(client)"
                  :key="role"
                  x-small
                  text
                  :loading="roleUpdating === client.cldbid + role"
                  @click="setRole(client, role)"
                >
                  {{ $t("TeamSpeak.MakeRole", { role: roles[role].name }) }}
                </v-btn>
              </td>
            </tr>
          </tbody>
        </v-simple-table>
      </v-card-text>
    </template>

    <!-- The channel is the channel of another team. -->
    <v-dialog v-model="conflictDialog" max-width="520" persistent>
      <v-card>
        <v-card-title class="headline">
          {{ $t("TeamSpeak.ConflictTitle") }}
        </v-card-title>
        <v-card-text>
          {{
            $t("TeamSpeak.ConflictText", {
              channel: form.channel_name,
              team: conflict ? conflict.team_name : ""
            })
          }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="resolveConflict(false)">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="error" text @click="resolveConflict(true)">
            {{ $t("TeamSpeak.ConflictReplace") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script>
const DEFAULT_FORM = () => ({
  enabled: false,
  server_id: null,
  channel_name: ""
});

// Settings of a team's channel, as checked by G5API (teamspeaklogic.ts).
const TEAM_CHANNEL = { maxClients: 7, codec: 4, codecQuality: 10 };
const CODECS = {
  0: "Speex Narrowband",
  1: "Speex Wideband",
  2: "Speex Ultra-Wideband",
  3: "CELT Mono",
  4: "Opus Voice",
  5: "Opus Music"
};

export default {
  name: "TeamSpeakSettings",
  props: {
    teamId: [String, Number],
    // Team being created: the settings are saved by the page once the team exists (saveForNewTeam).
    creating: Boolean
  },
  data() {
    return {
      loadedAccessible: false,
      config: null,
      form: DEFAULT_FORM(),
      servers: [],
      loadingServers: false,
      channels: [],
      // Server the channels were listed from: listed again when it changes.
      channelsServer: null,
      channelsError: [],
      newChannelName: "",
      creatingChannel: false,
      fixingChannel: false,
      suggestions: [],
      clients: [],
      loadingChannels: false,
      loadingClients: false,
      saving: false,
      deleting: false,
      roleUpdating: null,
      // Channel groups of the team's channel (names as on the TeamSpeak server).
      roles: {
        player: { name: "Joueur", color: "blue-grey" },
        coach: { name: "Coach", color: "deep-purple" },
        stream: { name: "Stream", color: "red darken-2" }
      },
      conflict: null,
      conflictDialog: false,
      conflictAnswer: null,
      // Team being created: replace the team using the channel, as confirmed.
      forceOnCreate: false,
      message: "",
      messageType: "success",
      warnings: []
    };
  },
  computed: {
    // Only the team's owner and the admins can see and change it; anyone creating a team.
    accessible() {
      return this.creating || this.loadedAccessible;
    },
    channelItems() {
      return this.channels.map(c => ({
        text: `${c.path} (${c.total_clients})${
          this.channelIssues(c).length ? " ⚠" : ""
        }`,
        value: c.path
      }));
    },
    // The listed channel chosen (by path, or by name when it is unique).
    selectedChannel() {
      const wanted = (this.form.channel_name || "").trim().toLowerCase();
      if (!wanted) return null;
      const byPath = this.channels.filter(c => c.path.toLowerCase() === wanted);
      if (byPath.length === 1) return byPath[0];
      const byName = this.channels.filter(c => c.name.toLowerCase() === wanted);
      return byName.length === 1 ? byName[0] : null;
    },
    selectedIssues() {
      return this.selectedChannel
        ? this.channelIssues(this.selectedChannel)
        : [];
    },
    stateColor() {
      switch (this.config?.comms_state) {
        case "all_muted":
          return "red";
        case "coach_only":
          return "deep-purple";
        case "live":
          return "green";
        default:
          return "grey";
      }
    }
  },
  watch: {
    "form.server_id"() {
      this.channels = [];
      this.channelsServer = null;
      this.suggestions = [];
      if (this.form.enabled) this.loadChannels();
    },
    "form.enabled"(enabled) {
      if (enabled && !this.servers.length) this.loadServers();
    }
  },
  async created() {
    await this.load();
  },
  methods: {
    async load() {
      if (this.creating) return this.loadServers();
      if (!this.teamId || this.teamId === "create") return;
      const res = await this.GetTeamSpeak(this.teamId);
      this.loadedAccessible = res.ok && res.teamspeak !== undefined;
      if (!this.loadedAccessible) return;
      await this.loadServers();
      this.applyConfig(res.teamspeak);
      if (this.config?.enabled && this.config?.channel_id) this.loadClients();
    },
    async loadServers() {
      this.loadingServers = true;
      const res = await this.GetTeamSpeakServerOptions();
      this.loadingServers = false;
      this.servers = res.ok ? res.servers : [];
    },
    applyConfig(config) {
      this.config = config;
      const form = DEFAULT_FORM();
      if (config) {
        form.enabled = config.enabled;
        form.server_id = config.server_id;
        form.channel_name = config.channel_name || "";
      }
      this.form = form;
    },
    showMessage(text, type = "success", warnings = []) {
      this.message = text;
      this.messageType = type;
      this.warnings = warnings;
    },
    // Lists the channels of the chosen server (again only when the server changes).
    async loadChannels() {
      const serverId = this.form.server_id;
      if (!serverId || this.loadingChannels || this.channelsServer === serverId)
        return;
      this.loadingChannels = true;
      this.channelsError = [];
      const res = await this.GetTeamSpeakChannels(serverId);
      this.loadingChannels = false;
      this.channelsServer = serverId;
      if (!res.ok) {
        this.channels = [];
        this.channelsError = [res.message];
        return;
      }
      this.channels = res.channels;
    },
    // What differs from the settings of a team's channel (as channelIssues in G5API).
    channelIssues(channel) {
      const issues = [];
      if (channel.max_clients !== TEAM_CHANNEL.maxClients)
        issues.push("max_clients");
      if (channel.codec != null && channel.codec !== TEAM_CHANNEL.codec)
        issues.push("codec");
      if (
        channel.codec_quality != null &&
        channel.codec_quality !== TEAM_CHANNEL.codecQuality
      )
        issues.push("codec_quality");
      return issues;
    },
    describeChannel(channel) {
      const max = channel.max_clients == null ? "∞" : channel.max_clients;
      const codec = CODECS[channel.codec] || `codec ${channel.codec}`;
      return this.$t("TeamSpeak.ChannelSettings", {
        max,
        codec,
        quality: channel.codec_quality
      });
    },
    // The changed channel replaces the listed one.
    updateListedChannel(channel) {
      const index = this.channels.findIndex(c => c.cid === channel.cid);
      if (index >= 0) this.channels.splice(index, 1, channel);
      else this.channels.push(channel);
    },
    async createChannel() {
      const name = this.newChannelName.trim();
      if (!name || !this.form.server_id || this.creatingChannel) return;
      this.creatingChannel = true;
      const res = await this.CreateTeamSpeakChannel(this.form.server_id, name);
      this.creatingChannel = false;
      if (!res.ok) return this.showMessage(res.message, "error");
      this.updateListedChannel(res.channel);
      this.form.channel_name = res.channel.path;
      this.newChannelName = "";
      this.suggestions = [];
      this.showMessage(
        this.$t("TeamSpeak.ChannelCreated", { channel: res.channel.path })
      );
    },
    async fixChannel() {
      if (!this.selectedChannel || this.fixingChannel) return;
      this.fixingChannel = true;
      const res = await this.FixTeamSpeakChannel(
        this.form.server_id,
        this.selectedChannel.cid
      );
      this.fixingChannel = false;
      if (!res.ok) return this.showMessage(res.message, "error");
      this.updateListedChannel(res.channel);
      this.showMessage(
        this.$t("TeamSpeak.ChannelFixed", { channel: res.channel.path })
      );
    },
    // Asks whether to take the channel from the team using it. Resolves true when confirmed.
    askConflict(conflict) {
      this.conflict = conflict;
      this.conflictDialog = true;
      return new Promise(resolve => (this.conflictAnswer = resolve));
    },
    resolveConflict(replace) {
      this.conflictDialog = false;
      if (this.conflictAnswer) this.conflictAnswer(replace);
      this.conflictAnswer = null;
    },
    async save(force = false) {
      if (this.form.enabled && !this.$refs.tsForm.validate()) return;
      this.saving = true;
      const res = await this.SaveTeamSpeak(this.teamId, {
        ...this.form,
        force
      });
      this.saving = false;
      if (!res.ok && res.status === 409 && res.conflict) {
        if (await this.askConflict(res.conflict)) return this.save(true);
        return;
      }
      if (!res.ok) return this.showMessage(res.message, "error");
      this.applyConfig(res.teamspeak);
      this.suggestions = res.suggestions || [];
      if (res.error) {
        this.showMessage(
          `${this.$t("TeamSpeak.SetupError")} ${res.error}`,
          "warning"
        );
      } else if (res.setup) {
        this.showMessage(
          this.$t("TeamSpeak.SetupDone", {
            channel: res.setup.channel.path,
            cid: res.setup.channel.cid
          }),
          res.setup.warnings.length ? "warning" : "success",
          res.setup.warnings
        );
        this.loadClients();
      } else {
        this.clients = [];
        this.showMessage(this.$t("TeamSpeak.Saved"));
      }
    },
    async remove() {
      this.deleting = true;
      const res = await this.DeleteTeamSpeak(this.teamId);
      this.deleting = false;
      if (!res.ok) return this.showMessage(res.message, "error");
      this.applyConfig(null);
      this.clients = [];
      this.showMessage(this.$t("TeamSpeak.Removed"));
    },
    // Team being created: whether the TeamSpeak settings can be saved (off, or a free channel / one to take).
    async validateForNewTeam() {
      this.forceOnCreate = false;
      if (!this.form.enabled) return true;
      if (!this.$refs.tsForm.validate()) {
        this.showMessage(this.$t("TeamSpeak.CreateInvalid"), "error");
        return false;
      }
      const res = await this.CheckTeamSpeakChannel(
        this.form.server_id,
        this.form.channel_name,
        null
      );
      if (!res.ok) {
        this.suggestions = res.suggestions || [];
        this.showMessage(res.message, "error");
        return false;
      }
      if (res.conflict) {
        if (!(await this.askConflict(res.conflict))) return false;
        this.forceOnCreate = true;
      }
      return true;
    },
    // Team just created: saves its TeamSpeak settings and sets up its channel when TeamSpeak is on.
    async saveForNewTeam(teamId) {
      if (!this.form.enabled) return;
      const res = await this.SaveTeamSpeak(teamId, {
        ...this.form,
        force: this.forceOnCreate
      });
      // The team page shows the TeamSpeak settings (and their error) next.
      if (!res.ok)
        // eslint-disable-next-line no-console
        console.error(
          "TeamSpeak settings of the new team not saved:",
          res.message
        );
    },
    async loadClients() {
      this.loadingClients = true;
      const res = await this.GetTeamSpeakClients(this.teamId);
      this.loadingClients = false;
      if (res.ok) this.clients = res.clients;
    },
    async setRole(client, role) {
      this.roleUpdating = client.cldbid + role;
      const res = await this.SetTeamSpeakClientRole(
        this.teamId,
        client.cldbid,
        role
      );
      this.roleUpdating = null;
      if (!res.ok) return this.showMessage(res.message, "error");
      await this.loadClients();
    },
    otherRoles(client) {
      return Object.keys(this.roles).filter(role => role !== client.role);
    }
  }
};
</script>
