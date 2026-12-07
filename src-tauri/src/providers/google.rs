use std::io::Read;
use std::time::Duration;

use oauth2::url::Url;
use reqwest::blocking::{Client, Response};
use reqwest::header::{IF_MATCH, RETRY_AFTER};
use serde::{Deserialize, Serialize};
use serde_json::Value;

const BASE_URL: &str = "https://www.googleapis.com/calendar/v3/";
const MAX_RESPONSE_BYTES: u64 = 4 * 1024 * 1024;
const PAGE_SIZE: &str = "2500";

#[derive(Clone)]
pub struct GoogleApi {
    client: Client,
    base_url: Url,
}

#[derive(Debug)]
pub struct GoogleApiError {
    pub status: Option<u16>,
    pub reason: Option<String>,
    pub retry_after: Option<Duration>,
}

#[derive(Debug, Deserialize)]
pub struct EventPage {
    #[serde(default)]
    pub items: Vec<GoogleEvent>,
    #[serde(rename = "nextPageToken")]
    pub next_page_token: Option<String>,
    #[serde(rename = "nextSyncToken")]
    pub next_sync_token: Option<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleEvent {
    pub id: String,
    pub status: Option<String>,
    pub etag: Option<String>,
    pub summary: Option<String>,
    pub description: Option<String>,
    pub location: Option<String>,
    pub start: Option<GoogleEventDateTime>,
    pub end: Option<GoogleEventDateTime>,
    pub recurrence: Option<Vec<String>>,
    pub recurring_event_id: Option<String>,
    pub original_start_time: Option<GoogleEventDateTime>,
    pub created: Option<String>,
    pub updated: Option<String>,
    #[serde(flatten)]
    pub extra: serde_json::Map<String, Value>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleEventDateTime {
    pub date: Option<String>,
    pub date_time: Option<String>,
    pub time_zone: Option<String>,
    #[serde(flatten)]
    pub extra: serde_json::Map<String, Value>,
}

impl GoogleApi {
    pub fn new() -> Result<Self, GoogleApiError> {
        Self::with_base_url(BASE_URL, true)
    }

    pub(crate) fn with_base_url(base_url: &str, https_only: bool) -> Result<Self, GoogleApiError> {
        let client = Client::builder()
            .https_only(https_only)
            .redirect(reqwest::redirect::Policy::none())
            .connect_timeout(Duration::from_secs(10))
            .timeout(Duration::from_secs(30))
            .build()
            .map_err(|_| GoogleApiError::transport())?;
        let base_url = Url::parse(base_url).map_err(|_| GoogleApiError::transport())?;
        if https_only && base_url.scheme() != "https" {
            return Err(GoogleApiError::transport());
        }
        Ok(Self { client, base_url })
    }

    pub fn list_events_page(
        &self,
        access_token: &str,
        calendar_id: &str,
        sync_token: Option<&str>,
        page_token: Option<&str>,
    ) -> Result<EventPage, GoogleApiError> {
        if calendar_id.is_empty() || calendar_id.len() > 1024 {
            return Err(GoogleApiError::invalid());
        }
        let url = self.event_url(calendar_id, None)?;
        let mut request = self.client.get(url).bearer_auth(access_token).query(&[
            ("maxResults", PAGE_SIZE),
            ("singleEvents", "true"),
            ("showDeleted", "true"),
        ]);
        if let Some(token) = sync_token {
            request = request.query(&[("syncToken", token)]);
        }
        if let Some(token) = page_token {
            request = request.query(&[("pageToken", token)]);
        }
        let response = request.send().map_err(|_| GoogleApiError::transport())?;
        decode(response)
    }

    pub fn get_event(
        &self,
        access_token: &str,
        calendar_id: &str,
        event_id: &str,
    ) -> Result<GoogleEvent, GoogleApiError> {
        let response = self
            .client
            .get(self.event_url(calendar_id, Some(event_id))?)
            .bearer_auth(access_token)
            .send()
            .map_err(|_| GoogleApiError::transport())?;
        decode(response)
    }

    pub fn insert_event(
        &self,
        access_token: &str,
        calendar_id: &str,
        event_id: &str,
        event: &Value,
    ) -> Result<GoogleEvent, GoogleApiError> {
        let mut payload = event.clone();
        let Some(object) = payload.as_object_mut() else {
            return Err(GoogleApiError::invalid());
        };
        object.insert("id".to_owned(), Value::String(event_id.to_owned()));
        let response = self
            .client
            .post(self.event_url(calendar_id, None)?)
            .bearer_auth(access_token)
            .json(&payload)
            .send()
            .map_err(|_| GoogleApiError::transport())?;
        decode(response)
    }

    pub fn patch_event(
        &self,
        access_token: &str,
        calendar_id: &str,
        event_id: &str,
        etag: Option<&str>,
        mutation: &Value,
    ) -> Result<GoogleEvent, GoogleApiError> {
        let mut request = self
            .client
            .patch(self.event_url(calendar_id, Some(event_id))?)
            .bearer_auth(access_token)
            .json(mutation);
        if let Some(etag) = etag {
            request = request.header(IF_MATCH, etag);
        }
        decode(request.send().map_err(|_| GoogleApiError::transport())?)
    }

    pub fn delete_event(
        &self,
        access_token: &str,
        calendar_id: &str,
        event_id: &str,
        etag: Option<&str>,
    ) -> Result<(), GoogleApiError> {
        let mut request = self
            .client
            .delete(self.event_url(calendar_id, Some(event_id))?)
            .bearer_auth(access_token);
        if let Some(etag) = etag {
            request = request.header(IF_MATCH, etag);
        }
        let response = request.send().map_err(|_| GoogleApiError::transport())?;
        if response.status().is_success() || response.status().as_u16() == 404 {
            return Ok(());
        }
        Err(decode_error(response))
    }

    pub fn list_instances(
        &self,
        access_token: &str,
        calendar_id: &str,
        event_id: &str,
        page_token: Option<&str>,
    ) -> Result<EventPage, GoogleApiError> {
        let mut url = self.event_url(calendar_id, Some(event_id))?;
        url.path_segments_mut()
            .map_err(|_| GoogleApiError::invalid())?
            .push("instances");
        let mut request = self
            .client
            .get(url)
            .bearer_auth(access_token)
            .query(&[("maxResults", PAGE_SIZE)]);
        if let Some(token) = page_token {
            request = request.query(&[("pageToken", token)]);
        }
        decode(request.send().map_err(|_| GoogleApiError::transport())?)
    }

    fn event_url(&self, calendar_id: &str, event_id: Option<&str>) -> Result<Url, GoogleApiError> {
        let mut url = self.base_url.clone();
        let mut path = url
            .path_segments_mut()
            .map_err(|_| GoogleApiError::invalid())?;
        path.pop_if_empty()
            .push("calendars")
            .push(calendar_id)
            .push("events");
        if let Some(event_id) = event_id {
            path.push(event_id);
        }
        drop(path);
        Ok(url)
    }
}

fn decode<T: for<'de> Deserialize<'de>>(response: Response) -> Result<T, GoogleApiError> {
    if !response.status().is_success() {
        return Err(decode_error(response));
    }
    let mut body = Vec::new();
    response
        .take(MAX_RESPONSE_BYTES + 1)
        .read_to_end(&mut body)
        .map_err(|_| GoogleApiError::transport())?;
    if body.len() as u64 > MAX_RESPONSE_BYTES {
        return Err(GoogleApiError::oversized());
    }
    serde_json::from_slice(&body).map_err(|_| GoogleApiError::malformed())
}

fn decode_error(response: Response) -> GoogleApiError {
    let status = response.status().as_u16();
    let retry_after = response
        .headers()
        .get(RETRY_AFTER)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| {
            value
                .parse::<u64>()
                .ok()
                .map(Duration::from_secs)
                .or_else(|| {
                    time::OffsetDateTime::parse(
                        value,
                        &time::format_description::well_known::Rfc2822,
                    )
                    .ok()
                    .map(|when| {
                        Duration::from_secs(
                            when.unix_timestamp()
                                .saturating_sub(time::OffsetDateTime::now_utc().unix_timestamp())
                                .max(0) as u64,
                        )
                    })
                })
        });
    let mut body = Vec::new();
    let _ = response.take(64 * 1024).read_to_end(&mut body);
    let reason = serde_json::from_slice::<Value>(&body)
        .ok()
        .and_then(|value| {
            value["error"]["errors"][0]["reason"]
                .as_str()
                .map(str::to_owned)
        });
    GoogleApiError {
        status: Some(status),
        reason,
        retry_after,
    }
}

impl GoogleApiError {
    fn transport() -> Self {
        Self {
            status: None,
            reason: None,
            retry_after: None,
        }
    }
    fn invalid() -> Self {
        Self {
            status: Some(400),
            reason: Some("invalidRequest".into()),
            retry_after: None,
        }
    }
    fn malformed() -> Self {
        Self {
            status: Some(502),
            reason: Some("invalidProviderResponse".into()),
            retry_after: None,
        }
    }
    fn oversized() -> Self {
        Self {
            status: Some(502),
            reason: Some("responseTooLarge".into()),
            retry_after: None,
        }
    }
}

#[cfg(test)]
mod tests {
    use std::thread;

    use tiny_http::{Response as StubResponse, Server};

    use super::GoogleApi;

    #[test]
    fn production_adapter_deserializes_and_paginates_real_event_json() {
        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let handle = thread::spawn(move || {
            for body in [
                r#"{"items":[{"id":"one","status":"confirmed","etag":"\"a\"","summary":"First","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextPageToken":"page/2"}"#,
                r#"{"items":[{"id":"two","status":"cancelled","start":{"dateTime":"2026-12-07T09:00:00+01:00"},"end":{"dateTime":"2026-12-07T10:00:00+01:00"}}],"nextSyncToken":"opaque"}"#,
            ] {
                let request = server.recv().unwrap();
                assert!(
                    request.url().contains("calendar%40example.com")
                        || request.url().contains("calendar@example.com")
                );
                request.respond(StubResponse::from_string(body)).unwrap();
            }
        });
        let api =
            GoogleApi::with_base_url(&format!("http://{address}/calendar/v3/"), false).unwrap();
        let first = api
            .list_events_page("safe", "calendar@example.com", None, None)
            .unwrap();
        assert_eq!(first.items[0].summary.as_deref(), Some("First"));
        assert_eq!(first.next_page_token.as_deref(), Some("page/2"));
        let next = api
            .list_events_page(
                "safe",
                "calendar@example.com",
                None,
                first.next_page_token.as_deref(),
            )
            .unwrap();
        assert_eq!(next.items[0].status.as_deref(), Some("cancelled"));
        assert_eq!(
            next.items[0].start.as_ref().unwrap().date_time.as_deref(),
            Some("2026-12-07T09:00:00+01:00")
        );
        assert_eq!(next.next_sync_token.as_deref(), Some("opaque"));
        handle.join().unwrap();
    }
}
