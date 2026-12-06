import { ApiError } from "@/errors";
import { ApiSchema, DatabaseSchema } from "@/schema";
import { useEffect } from "react";
import { FormField, useFormData } from "react-lean-forms";
import { useNavigate, useParams } from "react-router-dom";
import { NetworkResource, useNetworkJsonResource } from "react-zod-networking";

export function EditModVersion({ session, user }: { session?: ApiSchema.UnencryptedSession, user?: DatabaseSchema.User }) {
    const navigate = useNavigate();
    const { modId, versionId } = useParams();

    const mod = useNetworkJsonResource({
        url: "/api/mod/" + modId,
        schema: ApiSchema.Mod
    });
    const version = useNetworkJsonResource({
        url: "/api/mod/" + modId + "/version/" + encodeURIComponent(versionId ?? ""),
        schema: ApiSchema.ModVersionDetails
    });

    const form = useFormData({
        file: ""
    });

    useEffect(() => {
        if(!session) navigate("/");
    }, [ session ]);

    if(!version.result) return <></>;

    const modURL = "/api/mod/" + modId + "/version/" + encodeURIComponent(version.result.version);
    
    return <div className="page">
        {mod.result && version.result && <>
            <h2>Edit Version {version.result.version} for {mod.result.name}</h2>

            <fieldset>
                <legend>Replace file</legend>

                <form
                    onSubmit={async event => {
                        event.preventDefault();

                        const formData = new FormData(event.target, event.submitter);

                        const response = await NetworkResource.patch(modURL + "/file", {
                            authorization: session?.token,
                            data: formData
                        });

                        if(response.error) {
                            const { type, error } = response.error;

                            if(type === ApiError.VALIDATION) {
                                form.getField(error.path[0])?.setError(error.message ?? "Error");
                            }
                        } else {
                            navigate("/mod/" + modId);
                        }
                    }}
                >
                    <div className={"form-field" + (form.fields.file.error ? " error" : "")}>
                        <label>Mod Archive File (.zip)</label>
                        <input type="file" name="file" accept=".zip" required />
                        <span className="error">{form.fields.file.error}</span>
                    </div>
                    <input type="submit" value="Update" />
                </form>
            </fieldset>

            <fieldset>
                <legend>Delete</legend>
                <button onClick={async () => {
                    if(confirm("Delete version " + version.result?.version + "?")) {
                        const result = await NetworkResource.del(modURL, {
                            authorization: session?.token
                        });

                        if(result.error) {
                            console.error(result.error);
                        } else {
                            navigate("/mod/" + modId);
                        }
                    }
                }}>Delete version</button>
            </fieldset>
        </>}
    </div>
}